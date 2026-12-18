import test from "node:test";
import assert from "node:assert/strict";
import { demoPhones } from "../src/lib/demoPhones.mjs";
import { previewRequest, shouldPreview } from "../src/lib/previewLogin.ts";

test("browser preview keeps demo identities and passes separate from staff", () => {
  const storage = new Map();
  globalThis.sessionStorage = {
    setItem: (k, v) => storage.set(k, v),
    getItem: k => storage.get(k) ?? null,
    removeItem: k => storage.delete(k),
  };
  try {
    assert.throws(() => previewRequest("otp", { phone: "+919000000001" }));
    for (const [phone, token] of demoPhones) {
      assert.equal(previewRequest("otp", { phone }).demoCode, token);
      assert.ok(shouldPreview("verify", { phone }));
      assert.throws(() => previewRequest("verify", { phone, token: "999999" }));
      assert.equal(previewRequest("verify", { phone, token }).role, "devotee");
      assert.equal(previewRequest("me", {}).phone, phone);
      assert.throws(() => previewRequest("verify", { phone, token }));
      assert.equal(shouldPreview("admin", {}), false);
      assert.equal(previewRequest("queue", {}).passes.length, 0);
      previewRequest("join", { label: "Demo", partySize: 2, lane: "General" });
      assert.equal(previewRequest("queue", {}).count, 1);
      previewRequest("cancel", { number: 1 });
      assert.equal(previewRequest("queue", {}).count, 0);
      previewRequest("logout", {});
      assert.equal(shouldPreview("me", {}), false);
    }
  } finally {
    delete globalThis.sessionStorage;
  }
});
