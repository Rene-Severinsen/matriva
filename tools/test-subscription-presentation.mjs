import assert from "node:assert/strict";
import test from "node:test";
import { subscriptionPresentation } from "../apps/mobile/src/screens/subscriptionPresentation.ts";

const now = Date.parse("2026-10-19T18:00:00Z");
const paid = { accessPlan: "pro", source: "billing", status: "active", expiresAt: "2026-10-20T13:26:46Z" };

test("verified store access is presented as active PRO", () => {
  const state = subscriptionPresentation(paid, now);
  assert.equal(state.pro, true);
  assert.equal(state.store, true);
  assert.equal(state.badge, "PRO AKTIV");
});
test("expired cached access cannot still advertise active PRO", () => {
  const state = subscriptionPresentation(paid, Date.parse(paid.expiresAt));
  assert.equal(state.pro, false);
  assert.match(state.notice, /udløbet/);
});
test("a stored PRO plan never overrides backend Free access", () => {
  for (const status of ["expired", "billing_issue", "refunded_revoked", "cancelled"]) {
    assert.equal(subscriptionPresentation({ ...paid, plan: "pro", accessPlan: "free", status }, now).pro, false);
  }
});
test("complimentary access has a distinct identity and does not imply a purchase", () => {
  const state = subscriptionPresentation({ ...paid, source: "complimentary" }, now);
  assert.equal(state.pro, true);
  assert.equal(state.store, false);
  assert.equal(state.badge, "GRATIS PRO");
});
test("grace period retains backend-granted access and warns about payment", () => {
  const state = subscriptionPresentation({ ...paid, status: "grace_period" }, now);
  assert.equal(state.pro, true);
  assert.match(state.notice, /betalingen/);
});

test("an access expiry does not claim renewal without verified renewal data", () => {
  for (const subscription of [undefined, { autoRenew: null }, { autoRenew: true, renewalDate: null }]) {
    const state = subscriptionPresentation({ ...paid, subscription }, now);
    assert.equal(state.dateLabel, "Adgang indtil");
    assert.equal(state.dateValue, paid.expiresAt);
  }
});
test("renewal and cancellation use the signed store fields", () => {
  const renewalDate = "2026-10-21T18:00:00Z";
  assert.equal(subscriptionPresentation({ ...paid, subscription: { autoRenew: true, renewalDate } }, now).dateLabel, "Fornyes");
  assert.equal(subscriptionPresentation({ ...paid, subscription: { autoRenew: true, renewalDate } }, now).dateValue, renewalDate);
  const cancelled = subscriptionPresentation({ ...paid, subscription: { autoRenew: false, renewalDate, currentPeriodEndsAt: paid.expiresAt } }, now);
  assert.equal(cancelled.dateLabel, "Opsagt — adgang indtil");
  assert.equal(cancelled.dateValue, paid.expiresAt);
});

test("an old Apple period cannot shorten or renew complimentary access", () => {
  const state = subscriptionPresentation({ ...paid, source: "complimentary", expiresAt: undefined, subscription: { autoRenew: true, renewalDate: "2026-10-21T18:00:00Z", currentPeriodEndsAt: paid.expiresAt } }, now);
  assert.equal(state.dateLabel, "Varighed");
  assert.equal(state.dateValue, undefined);
});
test("an old renewal date is not advertised as an upcoming renewal", () => {
  const state = subscriptionPresentation({ ...paid, subscription: { autoRenew: true, renewalDate: "2026-10-18T18:00:00Z" } }, now);
  assert.equal(state.dateLabel, "Adgang indtil");
});
