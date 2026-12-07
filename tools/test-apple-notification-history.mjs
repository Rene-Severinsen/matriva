import assert from "node:assert/strict";
import { generateKeyPairSync } from "node:crypto";
import { after, test } from "node:test";
import { assertSafeSmokeDatabase } from "./smoke-database.mjs";
process.env.DATABASE_URL ??= "postgresql://matriva:matriva_dev_password@127.0.0.1:56432/matriva_dev";
assertSafeSmokeDatabase(process.env.DATABASE_URL);
const { pool } = await import("../apps/api/src/db.ts");
const { getAdminAppleNotificationHistory } = await import("../apps/api/src/apple-notification-history.ts");

const names = ["MATRIVA_APPLE_PRIVATE_KEY", "MATRIVA_APPLE_ISSUER_ID", "MATRIVA_APPLE_KEY_ID"];
const original = Object.fromEntries(names.map(name => [name, process.env[name]]));
const { privateKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
process.env.MATRIVA_APPLE_PRIVATE_KEY = privateKey.export({ type: "pkcs8", format: "pem" }).toString();
process.env.MATRIVA_APPLE_ISSUER_ID = "synthetic-test-issuer";
process.env.MATRIVA_APPLE_KEY_ID = "synthetic-test-key";
after(async () => {
  for (const name of names) if (original[name] === undefined) delete process.env[name]; else process.env[name] = original[name];
  await pool.end();
});

const input = { environment: "sandbox", transactionId: "synthetic-original" };
const payload = `synthetic.${Buffer.from(JSON.stringify({ notificationUUID: "synthetic-event", notificationType: "DID_RENEW" })).toString("base64url")}.synthetic`;
function mocks(t, { owned = true, auditFails = false, pages = [] } = {}) {
  const calls = [], queries = [];
  t.mock.method(pool, "query", async (sql, params) => {
    queries.push({ sql, params });
    if (sql.includes("select original_transaction_id")) return { rows: owned ? [{ original_transaction_id: input.transactionId }] : [] };
    if (auditFails) throw new Error("Synthetic audit failure");
    return { rows: [], rowCount: 1 };
  });
  t.mock.method(globalThis, "fetch", async (url, options) => {
    calls.push({ url: new URL(url), body: JSON.parse(options.body) });
    const page = pages[calls.length - 1] ?? { hasMore: false, notificationHistory: [{ signedPayload: payload, firstSendAttemptResult: "SUCCESS" }] };
    return new Response(JSON.stringify(page), { status: 200 });
  });
  return { calls, queries };
}

test("an explicit transaction must belong to the requested user and environment", async t => {
  const { calls, queries } = mocks(t, { owned: false });
  await assert.rejects(getAdminAppleNotificationHistory("synthetic-user", input, "synthetic-admin"), { code: "apple_notification_history_transaction_not_found" });
  assert.equal(calls.length, 0);
  assert.deepEqual(queries[0].params, ["synthetic-user", "sandbox", "synthetic-original"]);
});

test("raw history is audited with the actor before returning and normalized history omits JWS", async t => {
  const { queries } = mocks(t);
  const normalized = await getAdminAppleNotificationHistory("synthetic-user", input, "synthetic-admin");
  assert.equal(normalized.records[0].signedPayload, null);
  assert.equal(queries.length, 1);
  const raw = await getAdminAppleNotificationHistory("synthetic-user", { ...input, includeRaw: true }, "synthetic-admin");
  assert.equal(raw.records[0].signedPayload, payload);
  assert.match(queries.at(-1).sql, /insert into billing_payload_access_audit/);
  assert.deepEqual(queries.at(-1).params, ["synthetic-admin", "synthetic-user", "sandbox", "synthetic-original"]);
  assert.ok(!JSON.stringify(queries).includes(payload));
});

test("an audit failure prevents raw evidence from being returned", async t => {
  mocks(t, { auditFails: true });
  await assert.rejects(getAdminAppleNotificationHistory("synthetic-user", { ...input, includeRaw: true }, "synthetic-admin"), /Synthetic audit failure/);
});

test("Apple pagination keeps the body and time window fixed and sends its token in the URL", async t => {
  const { calls } = mocks(t, { pages: [
    { hasMore: true, paginationToken: "synthetic-next-page", notificationHistory: [] },
    { hasMore: false, notificationHistory: [] }
  ] });
  const first = await getAdminAppleNotificationHistory("synthetic-user", { ...input, onlyFailures: true }, "synthetic-admin");
  assert.equal(first.hasMore, true);
  assert.ok(first.nextCursor);
  const second = await getAdminAppleNotificationHistory("synthetic-user", { ...input, onlyFailures: true, cursor: first.nextCursor }, "synthetic-admin");
  assert.equal(second.nextCursor, null);
  assert.equal(calls[0].url.search, "");
  assert.equal(calls[1].url.searchParams.get("paginationToken"), "synthetic-next-page");
  assert.deepEqual(calls[1].body, calls[0].body);
  assert.equal(calls[1].body.onlyFailures, true);
  assert.equal(second.startDate, first.startDate);
  assert.equal(second.endDate, first.endDate);
});

test("continuation cannot be reused for another user, criteria or a forged cursor", async t => {
  const { calls } = mocks(t, { pages: [{ hasMore: true, paginationToken: "synthetic-next", notificationHistory: [] }] });
  const first = await getAdminAppleNotificationHistory("synthetic-user", input, "synthetic-admin");
  for (const [user, request] of [
    ["another-user", { ...input, cursor: first.nextCursor }],
    ["synthetic-user", { ...input, onlyFailures: true, cursor: first.nextCursor }],
    ["synthetic-user", { ...input, cursor: `forged.${first.nextCursor.split(".")[1]}` }]
  ]) await assert.rejects(getAdminAppleNotificationHistory(user, request, "synthetic-admin"), { code: "apple_history_cursor_invalid" });
  assert.equal(calls.length, 1);
});

test("upstream failure and a missing continuation fail cleanly", async t => {
  mocks(t, { pages: [{ hasMore: true, notificationHistory: [] }] });
  await assert.rejects(getAdminAppleNotificationHistory("synthetic-user", input, "synthetic-admin"), { code: "apple_notification_history_failed" });
  t.mock.method(globalThis, "fetch", async () => { throw new Error("Synthetic network failure"); });
  await assert.rejects(getAdminAppleNotificationHistory("synthetic-user", input, "synthetic-admin"), { code: "apple_notification_history_failed" });
});

test("malformed and null upstream bodies become controlled history errors", async t => {
  mocks(t);
  for(const body of ["null", "<html>not-json</html>"]){
    t.mock.method(globalThis,"fetch",async()=>new Response(body,{status:200}));
    await assert.rejects(getAdminAppleNotificationHistory("synthetic-user",input,"synthetic-admin"),{code:"apple_notification_history_failed"});
  }
});
