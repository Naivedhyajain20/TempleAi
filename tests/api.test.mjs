import { demoPhones } from "../src/lib/demoPhones.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { createApi } from "../server/api.mjs";
test("demo codes expire, rotate and cannot be replayed, staff controls shared queue", async (t) => {
  let time = Date.now();
  const handle = createApi(":memory:", () => time);
  t.after(() => handle.close());
  function client() {
    let cookie = "";
    return async (path, data = {}, status = 200) => {
      const req = Readable.from([JSON.stringify(data)]);
      Object.assign(req, {
        method: "POST",
        url: "/" + path,
        headers: { cookie, "content-type": "application/json" },
      });
      let result;
      const res = {
        statusCode: 200,
        setHeader(k, v) {
          if (k === "Set-Cookie") cookie = v.split(";")[0];
        },
        end(s) {
          result = JSON.parse(s);
        },
      };
      await handle(req, res);
      assert.equal(res.statusCode, status, path + " " + (result?.error || ""));
      return result;
    };
  }
  const guest = client(),
    staff = client(),
    other = client();
  assert.equal(demoPhones.size, 5);
  assert.equal(new Set(demoPhones.values()).size, 5);
  for (const [phone, token] of demoPhones) {
    const visitor = client();
    for (let i = 0; i < 2; i++) {
      assert.equal((await visitor("otp", { phone })).demoCode, token);
    }
    await visitor("verify", { phone, token: "999999" }, 400);
    const profile = await visitor("verify", { phone, token });
    assert.equal(profile.phone, phone);
    assert.equal(profile.role, "devotee");
    await visitor("verify", { phone, token }, 400);
    await visitor("logout");
  }
  const phone = "+919000000009";
  const issue = async () => (await guest("otp", { phone })).demoCode;
  const first = await issue(),
    second = await issue();
  assert.match(first, /^\d{6}$/);
  assert.notEqual(first, second);
  await guest("verify", { phone, token: first }, 400);
  time += 120001;
  await guest("verify", { phone, token: second }, 400);
  const token = await issue();
  const user = await guest("verify", { phone, token, name: "Visitor" });
  await other("verify", { phone, token }, 400);
  assert.equal((await guest("me")).id, user.id);
  await guest("control", { action: "next" }, 400);
  await guest("publish", {}, 400);
  const admin = {
    email: process.env.SOMPATH_ADMIN_EMAIL || "admin@sompath.test",
    password: process.env.SOMPATH_ADMIN_PASSWORD || "SomPath@2026",
  };
  await staff("admin", { ...admin, password: "wrong password" }, 400);
  await staff("admin", admin);
  const join = { label: "Family", partySize: 3, lane: "General" };
  await guest("join", join);
  await guest("join", join, 400);
  const pass = (await guest("queue")).passes[0];
  assert.deepEqual((await other("queue")).passes, []);
  assert.equal((await staff("scan", { qr: pass.qr })).number, pass.number);
  await staff("control", { action: "pause" });
  await staff("control", { action: "next" }, 400);
  await staff("control", { action: "resume" });
  await staff("control", { action: "next" });
  assert.equal((await guest("queue")).passes[0].stage, "called");
  await staff("control", { action: "served", number: pass.number });
  await staff("scan", { qr: pass.qr }, 400);
  await guest("logout");
  assert.equal(await guest("me"), null);
  await guest("verify", { phone, token: await issue() });
  assert.equal((await guest("queue")).passes[0].stage, "served");
  const r = {
    people: 15,
    zone: "main-gate",
    captured_at: new Date(time).toISOString(),
  };
  await staff("publish", r);
  await staff("publish", r, 400);
  assert.deepEqual(await guest("readings"), [r]);
  await guest("contact", {
    name: "A",
    email: "a@example.test",
    message: "Where?",
  });
  await guest("report", {}, 400);
  assert.equal((await staff("report")).messages.length, 1);
  await other("signup", {
    name: "Riya",
    email: "riya@example.test",
    password: "demo email pass",
  });
  await other("logout");
  await other("login", {
    email: "riya@example.test",
    password: "demo email pass",
  });
  assert.equal((await other("me")).name, "Riya");
});
