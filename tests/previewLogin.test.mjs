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

    assert.throws(() =>
      previewRequest("admin", {
        email: "admin@sompath.test",
        password: "wrong-password",
      }),
    );
    assert.throws(() =>
      previewRequest("admin", {
        email: "other@sompath.test",
        password: "admin@sompath.test",
      }),
    );
    const adminProfile = previewRequest("admin", {
      email: "admin@sompath.test",
      password: "admin@sompath.test",
    });
    assert.equal(adminProfile.role, "admin");
    assert.equal(adminProfile.email, "admin@sompath.test");
    assert.equal(shouldPreview("me", {}), true);
    assert.equal(shouldPreview("readings", {}), true);
    assert.equal(shouldPreview("drills", {}), true);
    assert.equal(shouldPreview("report", {}), true);
    assert.equal(shouldPreview("control", {}), true);
    assert.equal(shouldPreview("publish", {}), true);
    assert.equal(shouldPreview("scan", {}), true);
    assert.equal(shouldPreview("admin", {}), false);
    assert.equal(previewRequest("me", {}).role, "admin");
    assert.throws(() =>
      previewRequest("join", { label: "Demo", partySize: 1, lane: "General" }),
    );
    assert.throws(() => previewRequest("scan", { qr: "abc" }));
    previewRequest("control", { action: "pause" });
    previewRequest("control", { action: "notice", text: "Gate 1 busy" });
    const q = previewRequest("queue", {});
    assert.equal(q.paused, true);
    assert.equal(q.notice, "Gate 1 busy");
    assert.throws(() => previewRequest("control", { action: "next" }));
    previewRequest("control", { action: "resume" });
    assert.equal(previewRequest("queue", {}).paused, false);
    const reading = {
      zone: "main-gate",
      captured_at: new Date().toISOString(),
      people: 42,
    };
    previewRequest("publish", reading);
    assert.throws(() => previewRequest("publish", reading));
    assert.deepEqual(previewRequest("readings", {}), [reading]);
    const drills = [{ id: "d-1", status: "Open Drill" }];
    assert.deepEqual(previewRequest("drills", { list: drills }), drills);
    assert.deepEqual(previewRequest("drills", {}), drills);
    assert.ok(previewRequest("report", {}).history.length >= 4);
    previewRequest("logout", {});
    assert.equal(shouldPreview("me", {}), false);
    assert.equal(shouldPreview("readings", {}), false);
  } finally {
    delete globalThis.sessionStorage;
  }
});
