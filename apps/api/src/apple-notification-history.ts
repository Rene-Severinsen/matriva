import { createHmac, createSign, timingSafeEqual } from "node:crypto";
import { adminAppleNotificationHistoryRequestSchema, adminAppleNotificationHistoryResponseSchema } from "@matriva/shared";
import { ApiError, pool } from "./db.ts";

const APPLE_HISTORY_URL = {
  sandbox: "https://api.storekit-sandbox.apple.com/inApps/v1/notifications/history",
  production: "https://api.storekit.apple.com/inApps/v1/notifications/history"
} as const;

function base64Url(value: string | Buffer) {
  return Buffer.from(value).toString("base64url");
}

function applePrivateKey() {
  const configured = process.env.MATRIVA_APPLE_PRIVATE_KEY?.replace(/\\n/g, "\n").trim();
  if (!configured) return null;
  if (configured.includes("BEGIN PRIVATE KEY") || configured.includes("BEGIN EC PRIVATE KEY")) return configured;

  // Some hosting secret editors remove PEM headers and fold the body into
  // whitespace-separated text. Rebuild a standard PKCS#8 PEM without ever
  // logging or returning the key material.
  const body = configured.replace(/\s+/g, "");
  if (!/^[A-Za-z0-9+/=]+$/.test(body)) return configured;
  const lines = body.match(/.{1,64}/g)?.join("\n");
  const pemHeader = ["-----BEGIN", "PRIVATE KEY-----"].join(" ");
  const pemFooter = ["-----END", "PRIVATE KEY-----"].join(" ");
  return lines ? `${pemHeader}\n${lines}\n${pemFooter}` : configured;
}

function createAppleApiToken() {
  const issuerId = process.env.MATRIVA_APPLE_ISSUER_ID?.trim();
  const keyId = process.env.MATRIVA_APPLE_KEY_ID?.trim();
  const privateKey = applePrivateKey();
  if (!issuerId || !keyId || !privateKey) return null;

  const issuedAt = Math.floor(Date.now() / 1000);
  const header = base64Url(JSON.stringify({ alg: "ES256", kid: keyId, typ: "JWT" }));
  const payload = base64Url(JSON.stringify({
    iss: issuerId,
    iat: issuedAt,
    exp: issuedAt + 300,
    aud: "appstoreconnect-v1",
    bid: process.env.MATRIVA_APPLE_BUNDLE_ID ?? "dk.matriva.app"
  }));
  const signingInput = `${header}.${payload}`;
  const signer = createSign("SHA256");
  signer.update(signingInput);
  signer.end();
  const signature = signer.sign({ key: privateKey, dsaEncoding: "ieee-p1363" });
  return `${signingInput}.${base64Url(signature)}`;
}

function decodedJwsPayload(value: unknown): Record<string, unknown> {
  if (typeof value !== "string") return {};
  const [, payload] = value.split(".");
  if (!payload) return {};
  try {
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    return decoded && typeof decoded === "object" ? decoded as Record<string, unknown> : {};
  } catch {
    return {};
  }
}

function isoDate(value: unknown) {
  if (typeof value !== "number" || !Number.isFinite(value)) return null;
  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

function stringValue(value: unknown) {
  return typeof value === "string" && value.length > 0 ? value : null;
}

function compactRecord(item: Record<string, unknown>, includeRaw: boolean) {
  const notification = decodedJwsPayload(item.signedPayload);
  const data = notification.data && typeof notification.data === "object" ? notification.data as Record<string, unknown> : {};
  const transaction = decodedJwsPayload(data.signedTransactionInfo);
  const renewal = decodedJwsPayload(data.signedRenewalInfo);
  const firstSendAttemptResult = stringValue(item.firstSendAttemptResult);
  return {
    notificationUUID: stringValue(notification.notificationUUID),
    notificationType: stringValue(notification.notificationType),
    subtype: stringValue(notification.subtype),
    signedDate: isoDate(notification.signedDate),
    environment: stringValue(transaction.environment) ?? stringValue(notification.data && typeof notification.data === "object" ? (notification.data as Record<string, unknown>).environment : null),
    bundleId: stringValue(transaction.bundleId),
    transactionId: stringValue(transaction.transactionId),
    originalTransactionId: stringValue(transaction.originalTransactionId),
    productId: stringValue(transaction.productId) ?? stringValue(renewal.productId),
    expiresDate: isoDate(transaction.expiresDate),
    firstSendAttemptResult,
    deliveryStatus: firstSendAttemptResult === "SUCCESS" ? "delivered" : firstSendAttemptResult ? "failed" : "unknown",
    signedPayload: includeRaw && typeof item.signedPayload === "string" ? item.signedPayload : null
  } as const;
}

type HistoryCursor = {
  userId: string; transactionId: string; environment: "sandbox" | "production";
  startDate: string; endDate: string; onlyFailures: boolean; includeRaw: boolean;
  days: number; paginationToken: string; expiresAt: number;
};

function cursorSignature(payload: string) {
  return createHmac("sha256", applePrivateKey()!).update(payload).digest();
}

function encodeCursor(value: HistoryCursor) {
  const payload = base64Url(JSON.stringify(value));
  return `${payload}.${cursorSignature(payload).toString("base64url")}`;
}

function decodeCursor(cursor: string): HistoryCursor {
  try {
    const [payload, signature, extra] = cursor.split(".");
    if (!payload || !signature || extra !== undefined) throw new Error("shape");
    const expected = cursorSignature(payload);
    const actual = Buffer.from(signature, "base64url");
    if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) throw new Error("signature");
    const parsed: HistoryCursor = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    if (!parsed || typeof parsed.paginationToken !== "string" || !parsed.paginationToken
      || !Number.isFinite(parsed.expiresAt) || parsed.expiresAt <= Date.now()
      || !Number.isFinite(Date.parse(parsed.startDate)) || !Number.isFinite(Date.parse(parsed.endDate))) throw new Error("expired");
    return parsed;
  } catch {
    throw new ApiError(400, "apple_history_cursor_invalid", "Historikvisningen er udløbet eller ugyldig. Hent historikken igen.");
  }
}

async function requestHistory(environment: "sandbox" | "production", token: string, body: Record<string, unknown>, paginationToken?: string) {
  const url = new URL(APPLE_HISTORY_URL[environment]);
  if (paginationToken) url.searchParams.set("paginationToken", paginationToken);
  let response: Response;
  try {
    response = await fetch(url, {
      method: "POST",
      headers: { authorization: `Bearer ${token}`, "content-type": "application/json" },
      body: JSON.stringify(body), signal: AbortSignal.timeout(15_000)
    });
  } catch {
    throw new ApiError(502, "apple_notification_history_failed", "Apple Notification History kunne ikke hentes. Prøv igen senere.");
  }
  let payload: Record<string, unknown>;
  try { payload = await response.json() as Record<string, unknown>; }
  catch { throw new ApiError(502, "apple_notification_history_failed", "Apple returnerede et ugyldigt historiksvar."); }
  if (!payload || typeof payload !== "object" || Array.isArray(payload)) {
    throw new ApiError(502, "apple_notification_history_failed", "Apple returnerede et ugyldigt historiksvar.");
  }
  if (!response.ok) {
    const reason = typeof payload.errorCode === "number" ? ` Apple error ${payload.errorCode}.` : "";
    throw new ApiError(502, "apple_notification_history_failed", `Apple Notification History kunne ikke hentes.${reason}`);
  }
  if (!Array.isArray(payload.notificationHistory)) throw new ApiError(502, "apple_notification_history_failed", "Apple returnerede et ugyldigt historiksvar.");
  return payload;
}

export async function getAdminAppleNotificationHistory(userId: string, input: unknown, actorUserId: string) {
  const request = adminAppleNotificationHistoryRequestSchema.parse(input);
  const token = createAppleApiToken();
  const checkedAt = new Date().toISOString();
  const now = new Date();
  let endDate = now.toISOString();
  let startDate = new Date(now.getTime() - request.days * 24 * 60 * 60 * 1000).toISOString();
  if (!token) {
    return adminAppleNotificationHistoryResponseSchema.parse({
      configured: false, environment: request.environment, transactionId: null,
      startDate, endDate, hasMore: false, nextCursor: null, records: [], checkedAt
    });
  }

  // An explicit ID is a filter, never authority to inspect another user's purchase.
  const subscription = await pool.query(`select original_transaction_id from billing_subscriptions
    where user_id = $1 and provider = 'apple' and environment = $2 and original_transaction_id is not null
      and ($3::text is null or original_transaction_id = $3)
    order by updated_at desc limit 1`, [userId, request.environment, request.transactionId ?? null]);
  const transactionId: string | undefined = subscription.rows[0]?.original_transaction_id;
  if (!transactionId) throw new ApiError(404, "apple_notification_history_transaction_not_found", "Brugeren har ikke et Apple originalt transaktions-ID i denne kontekst.");

  let paginationToken: string | undefined;
  if (request.cursor) {
    const cursor = decodeCursor(request.cursor);
    if (cursor.userId !== userId || cursor.transactionId !== transactionId || cursor.environment !== request.environment
      || cursor.onlyFailures !== request.onlyFailures || cursor.includeRaw !== request.includeRaw || cursor.days !== request.days) {
      throw new ApiError(400, "apple_history_cursor_invalid", "Historikkriterierne er ændret. Hent historikken igen.");
    }
    paginationToken = cursor.paginationToken;
    startDate = cursor.startDate; endDate = cursor.endDate;
  }

  // Apple requires identical request bodies across pages; only the query token changes.
  const result = await requestHistory(request.environment, token, {
    startDate: Date.parse(startDate), endDate: Date.parse(endDate), transactionId,
    ...(request.onlyFailures ? { onlyFailures: true } : {})
  }, paginationToken);
  const items = result.notificationHistory as unknown[];
  const records = items.filter((item): item is Record<string, unknown> => Boolean(item) && typeof item === "object" && !Array.isArray(item))
    .map(item => compactRecord(item, request.includeRaw));
  const hasMore = result.hasMore === true;
  if (hasMore && (typeof result.paginationToken !== "string" || !result.paginationToken)) {
    throw new ApiError(502, "apple_notification_history_failed", "Apple returnerede ikke en gyldig fortsættelse til historikken.");
  }
  const nextCursor = hasMore ? encodeCursor({
    userId, transactionId, environment: request.environment, startDate, endDate,
    onlyFailures: request.onlyFailures, includeRaw: request.includeRaw, days: request.days,
    paginationToken: result.paginationToken as string, expiresAt: Date.now() + 15 * 60_000
  }) : null;

  // Audit must succeed before any raw evidence is sent to the browser. No JWS is copied here.
  if (request.includeRaw) {
    await pool.query(`insert into billing_payload_access_audit
      (actor_user_id, target_user_id, action, access_source, environment, original_transaction_id)
      values ($1, $2, 'view', 'apple_history', $3, $4)`, [actorUserId, userId, request.environment, transactionId]);
  }
  return adminAppleNotificationHistoryResponseSchema.parse({
    configured: true, environment: request.environment, transactionId,
    startDate, endDate, hasMore, nextCursor, records, checkedAt
  });
}
