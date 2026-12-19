import { EventEmitter } from "node:events";
import { demoPhones } from "../src/lib/demoPhones.mjs";
import test from "node:test";
import assert from "node:assert/strict";
import { Readable } from "node:stream";
import { createApi } from "../server/api.mjs";
function newClient(handle, onCookie = () => {}) {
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
        if (k === "Set-Cookie") {
          cookie = v.split(";")[0];
          onCookie(v);
        }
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

function configureTestEnv(t, production = false) {
  const keys = [
    "NODE_ENV",
    "SOMPATH_ADMIN_USERNAME",
    "SOMPATH_ADMIN_PASSWORD",
    "SOMPATH_DEVOTEE_PINS",
  ];
  const original = new Map(keys.map((k) => [k, process.env[k]]));
  for (const key of keys) delete process.env[key];
  process.env.NODE_ENV = production ? "production" : "test";
  t.after(() => {
    for (const [key, value] of original) {
      if (value === undefined) delete process.env[key];
      else process.env[key] = value;
    }
  });
}

for (const dialect of ["sqlite", "postgres"])
  test(
    dialect +
      " only five assigned numbers can sign in, challenges expire, and staff controls the shared queue",
    async (t) => {
      configureTestEnv(t);
      let time = Date.now();
      const store = dialect === "postgres" ? await pgTestStore() : undefined;
      const handle = createApi(":memory:", () => time, false, store);
      t.after(() => handle.close());
      const client = () => newClient(handle);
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
      const unlisted = "+919000000009";
      await guest("otp", { phone: unlisted }, 400);
      await guest("verify", { phone: unlisted, token: "999999" }, 400);
      const phone = "+910000000000";
      const issue = async () => (await guest("otp", { phone })).demoCode;
      const first = await issue();
      time += 120001;
      await guest("verify", { phone, token: first }, 400);
      const token = await issue();
      const user = await guest("verify", { phone, token, name: "Visitor" });
      await other("verify", { phone, token }, 400);
      assert.equal((await guest("me")).id, user.id);
      await guest("control", { action: "next" }, 400);
      await guest("publish", {}, 400);
      const admin = {
        username: "admin",
        password: "SomPath@2026",
      };
      await staff("admin", { ...admin, password: "wrong password" }, 400);
      await staff("admin", { ...admin, username: "admin@sompath.test" }, 400);
      assert.equal((await staff("admin", admin)).role, "admin");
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
      const signal = await guest("sync");
      assert.deepEqual(Object.keys(signal).sort(), ["queue", "readings"]);
      await staff("publish", r, 400);
      assert.deepEqual(await guest("sync"), signal);
      assert.deepEqual(await guest("readings"), [r]);
      await guest("contact", {
        name: "A",
        email: "a@example.test",
        message: "Where?",
      });
      assert.deepEqual(await guest("sync"), signal);
      assert.ok((await staff("sync")).report);
      await guest("report", {}, 400);
      assert.equal((await staff("report")).messages.length, 1);
      const oldLogin = {
        email: "riya@example.test",
        password: "old password",
        name: "Riya",
      };
      await other("signup", oldLogin, 400);
      await other("login", oldLogin, 400);
      assert.equal(await other("me"), null);
    },
  );

test("production rejects demo credentials, hides PINs, throttles logins and sets secure cookies", async (t) => {
  configureTestEnv(t, true);
  assert.throws(() => createApi(":memory:"), /SOMPATH_ADMIN_USERNAME/);
  process.env.SOMPATH_ADMIN_USERNAME = "desk";
  process.env.SOMPATH_ADMIN_PASSWORD = "SomPath@2026";
  assert.throws(() => createApi(":memory:"), /SOMPATH_ADMIN_PASSWORD/);
  process.env.SOMPATH_ADMIN_PASSWORD = "production-test-only";
  assert.throws(() => createApi(":memory:"), /SOMPATH_DEVOTEE_PINS/);
  process.env.SOMPATH_DEVOTEE_PINS = [...demoPhones.values()].join(",");
  assert.throws(() => createApi(":memory:"), /SOMPATH_DEVOTEE_PINS/);
  process.env.SOMPATH_DEVOTEE_PINS = "011112,222223,333334,444445,555556";
  let time = Date.now();
  const handle = createApi(":memory:", () => time);
  t.after(() => handle.close());
  let cookie;
  const guest = newClient(handle, (v) => {
    cookie = v;
  });
  const phone = "+911234567890";
  for (let i = 0; i < 5; i++) {
    assert.deepEqual(await guest("otp", { phone }), {});
    await guest("verify", { phone, token: demoPhones.get(phone) }, 400);
  }
  assert.match((await guest("otp", { phone }, 400)).error, /Too many/);
  time += 60001;
  assert.deepEqual(await guest("otp", { phone }), {});
  assert.equal(
    (await guest("verify", { phone, token: "011112" })).role,
    "devotee",
  );
  assert.match(cookie, /; Secure/);
  assert.match(cookie, /; HttpOnly/);
  const admin = {
    username: "desk",
    password: process.env.SOMPATH_ADMIN_PASSWORD,
  };
  const staff = newClient(handle);
  for (let i = 0; i < 10; i++)
    await staff("admin", { ...admin, password: "wrong" }, 400);
  assert.match((await staff("admin", admin, 400)).error, /Too many/);
  time += 60001;
  assert.equal((await staff("admin", admin)).role, "admin");
  time += 86400001;
  assert.equal(await staff("me"), null);
  assert.equal(await guest("me"), null);
});

test("staff and phone streams resync, publish only committed signals and keep private data out", async (t) => {
  configureTestEnv(t);
  const handle = createApi(":memory:");
  t.after(() => handle.close());
  let staffCookie;
  const staff = newClient(handle, (raw) => {
    staffCookie = raw.split(";")[0];
  });
  const visitor = newClient(handle);
  await staff("admin", { username: "admin", password: "SomPath@2026" });
  async function watch(cookie = "") {
    const messages = [];
    const res = Object.assign(new EventEmitter(), {
      setHeader() {},
      writeHead(code, headers) {
        assert.equal(code, 200);
        assert.match(headers["Content-Type"], /^text\/event-stream/);
      },
      write(text) {
        messages.push(text.split("data: ")[1].trim());
        return true;
      },
      end() {
        this.emit("close");
      },
    });
    await handle({ method: "GET", url: "/events", headers: { cookie } }, res);
    return { messages, res };
  }
  const phone = await watch();
  const desk = await watch(staffCookie);
  await staff("control", { action: "notice", text: "Gate B" });
  await staff("publish", { zone: "parking-north", people: 501 }, 400);
  await staff("publish", { zone: "parking-north", people: 0 });
  await staff("publish", { zone: "main-gate", people: 295 });
  assert.equal((await visitor("readings")).length, 2);
  const phoneNo = "+910000000000";
  const { demoCode } = await visitor("otp", { phone: phoneNo });
  await visitor("verify", { phone: phoneNo, token: demoCode });
  await visitor("contact", {
    name: "Private",
    email: "person@example.org",
    message: "Private message",
  });
  assert.deepEqual(phone.messages, ["sync", "queue", "readings", "readings"]);
  assert.deepEqual(desk.messages, [...phone.messages, "report"]);
  phone.res.end();
  await staff("control", { action: "pause" });
  assert.equal(phone.messages.length, 4);
  assert.deepEqual((await watch()).messages, ["sync"]);
  const fresh = await visitor("queue");
  assert.equal(fresh.paused, true);
  assert.equal(fresh.notice, "Gate B");
});

test("proxied requests accept only the configured browser origin", async (t) => {
  configureTestEnv(t);
  const previous = process.env.SOMPATH_PUBLIC_ORIGIN;
  process.env.SOMPATH_PUBLIC_ORIGIN = "https://temple.example";
  t.after(() => {
    if (previous === undefined) delete process.env.SOMPATH_PUBLIC_ORIGIN;
    else process.env.SOMPATH_PUBLIC_ORIGIN = previous;
  });
  const api = createApi(":memory:");
  t.after(() => api.close());
  for (const [origin, status] of [
    ["https://temple.example", 200],
    ["https://other.example", 400],
    ["http://temple.example", 400],
  ]) {
    const request = newClient((req, res) => {
      Object.assign(req.headers, { origin, host: "node.example" });
      return api(req, res);
    });
    await request("me", {}, status);
  }
});

test("health check confirms database access without returning user data", async (t) => {
  configureTestEnv(t);
  const api = createApi(":memory:");
  t.after(() => api.close());
  const headers = {};
  let body;
  await api(
    { method: "GET", url: "/health", headers: {} },
    {
      setHeader(key, value) {
        headers[key] = value;
      },
      end(value) {
        body = value;
      },
    },
  );
  assert.deepEqual(JSON.parse(body), { ok: true });
  assert.equal(headers["Cache-Control"], "no-store");
  assert.equal(headers["Set-Cookie"], undefined);
});

async function pgTestStore() {
  const { PGlite } = await import("@electric-sql/pglite");
  const { postgresStore } = await import("../server/postgres.mjs");
  const db = new PGlite();
  const client = {
    async query(sql, args) {
      if (sql.includes("CREATE TABLE")) return db.exec(sql);
      const result = await db.query(sql, args);
      return { ...result, rowCount: result.affectedRows };
    },
    release() {},
  };
  return postgresStore(null, {
    connect: async () => client,
    end: () => db.close(),
  });
}

test("public PIN sessions cannot view or modify private passes", async (t) => {
  configureTestEnv(t, true);
  process.env.SOMPATH_ADMIN_USERNAME = "desk";
  process.env.SOMPATH_ADMIN_PASSWORD = "production-test-only";
  process.env.SOMPATH_DEVOTEE_PINS = "011112,222223,333334,444445,555556";
  const handler = createApi(":memory:", Date.now, true, await pgTestStore());
  t.after(() => handler.close());
  const real = newClient(handler),
    demo = newClient(handler),
    second = newClient(handler);
  const phone = "+911234567890",
    token = demoPhones.get(phone);
  await real("otp", { phone });
  await real("verify", { phone, token: "011112" });
  const pass = { label: "Private", partySize: 2, lane: "General" };
  await real("join", pass);
  const before = await real("sync");
  await demo("demo", { phone, token: "000000" }, 400);
  await demo("demo", { phone: "+919000000009", token }, 400);
  for (const [phone, token] of demoPhones) {
    assert.equal((await demo("demo", { phone, token })).demo, true);
    assert.equal((await demo("me")).phone, phone);
    assert.deepEqual((await demo("queue")).passes, []);
    await demo("join", { ...pass, label: "Test" });
    assert.equal((await demo("queue")).passes[0].label, "Test");
    await second("demo", { phone, token });
    assert.deepEqual((await second("queue")).passes, []);
    await demo("report", {}, 400);
    await demo("contact", {}, 400);
    await demo("control", { action: "next" }, 400);
    await demo("cancel", { number: 1 });
    await demo("logout");
  }
  assert.deepEqual(await real("sync"), before);
  assert.equal((await real("queue")).passes[0].label, "Private");
});
