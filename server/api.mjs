import { createLiveFeed } from "./live.mjs";
import { demoPhones } from "../src/lib/demoPhones.mjs";
import { sqliteStore } from "./sqlite.mjs";
import {
  randomBytes,
  createHmac,
  createHash,
  timingSafeEqual,
} from "node:crypto";
import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
const parkingLimits = new Map([
  ["parking-north", 500],
  ["parking-east", 240],
  ["parking-drop", 60],
]);
const zones = new Set([
  "main-gate",
  "garbhagriha",
  "washrooms",
  "prasad-hall",
  "water-plaza",
  "south-exit",
  ...parkingLimits.keys(),
]);
const secret = () => randomBytes(24).toString("hex");
const digest = (value) => createHash("sha256").update(value).digest();
function matches(value, expected) {
  return (
    typeof value === "string" &&
    timingSafeEqual(digest(value), digest(expected))
  );
}
function credentials(production) {
  const username =
    process.env.SOMPATH_ADMIN_USERNAME?.trim().toLowerCase() ||
    (production ? "" : "admin");
  const password =
    process.env.SOMPATH_ADMIN_PASSWORD || (production ? "" : "SomPath@2026");
  if (!username || username.length > 64)
    throw Error("Set SOMPATH_ADMIN_USERNAME to a username of 1–64 characters.");
  if (
    password.length > 128 ||
    password.trim().length < (production ? 12 : 6) ||
    (production && password === "SomPath@2026")
  )
    throw Error(
      "Set SOMPATH_ADMIN_PASSWORD to a private password of 12–128 characters.",
    );
  const localPins = [...demoPhones.values()];
  const codes =
    process.env.SOMPATH_DEVOTEE_PINS?.split(",").map((pin) => pin.trim()) ??
    (production ? [] : localPins);
  if (
    codes.length !== demoPhones.size ||
    new Set(codes).size !== codes.length ||
    codes.some(
      (pin) => !/^\d{6}$/.test(pin) || (production && localPins.includes(pin)),
    )
  )
    throw Error(
      "Set SOMPATH_DEVOTEE_PINS to five distinct six-digit PINs separated by commas. Replace all demo PINs in production.",
    );
  const pins = new Map(
    [...demoPhones.keys()].map((phone, i) => [phone, codes[i]]),
  );
  // A credential rotation invalidates previous sessions without storing the keys.
  const key = digest(JSON.stringify([production, username, password, ...pins]));
  const sessionHash = (token) =>
    createHmac("sha256", key).update(token).digest("hex");
  return { production, username, password, pins, sessionHash };
}
class Problem extends Error {}
function requireThat(ok, msg = "Invalid request") {
  if (!ok) throw new Problem(msg);
}
function field(x, max = 80) {
  requireThat(typeof x === "string" && x.trim() && x.length <= max);
  return x.trim();
}
function emailOf(x) {
  const e = field(x, 255).toLowerCase();
  requireThat(/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(e), "Invalid email");
  return e;
}
function localPath() {
  const dir = join(homedir(), ".sompath");
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  return join(dir, "local.sqlite");
}
export function createApi(
  path,
  now = Date.now,
  secure = process.env.NODE_ENV === "production",
  store,
) {
  const { production, username, password, pins, sessionHash } =
    credentials(secure);
  const publicOrigin = process.env.SOMPATH_PUBLIC_ORIGIN?.trim();
  if (
    publicOrigin &&
    (!publicOrigin.startsWith("https://") ||
      new URL(publicOrigin).origin !== publicOrigin)
  )
    throw Error(
      "SOMPATH_PUBLIC_ORIGIN must be an HTTPS origin without a trailing slash.",
    );
  store ??= sqliteStore(path ?? localPath());
  const live = store.postgres ? null : createLiveFeed();
  async function handle({ one, all, run }, route, b, rawToken, cookie, peer) {
    const rowId = store.postgres ? "row_id" : "rowid";
    const get = async (k) =>
      (await one("SELECT v FROM settings WHERE k=?", k))?.v;
    const set = async (k, v) =>
      await run(
        "INSERT INTO settings VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v",
        k,
        v,
      );
    async function checkLimit(bucket, max, time) {
      const record = await one(
        "SELECT failures,expires FROM auth_failures WHERE bucket=?",
        bucket,
      );
      requireThat(
        !record || record.expires <= time || record.failures < max,
        "Too many attempts. Wait one minute and try again.",
      );
    }
    async function failedAttempt(bucket, time) {
      await run("DELETE FROM auth_failures WHERE expires<=?", time);
      await run(
        `INSERT INTO auth_failures VALUES (?,1,?)
         ON CONFLICT(bucket) DO UPDATE SET failures=auth_failures.failures+1`,
        bucket,
        time + 60000,
      );
    }
    const audit = async (action) =>
      await run(
        "INSERT INTO history(action,created) VALUES (?,?)",
        action,
        now(),
      );
    const active = "stage IN ('called','waiting')";

    const token = sessionHash(rawToken);
    const time = now();
    const owner = (
      await one(
        "SELECT owner FROM sessions WHERE token=? AND expires>?",
        token,
        time,
      )
    )?.owner;
    const demo = owner?.startsWith("demo:");
    if (route === "sync") {
      const rows = await all(
        "SELECT k,v FROM settings WHERE k IN ('rev:queue','rev:readings','rev:drills','rev:report')",
      );
      return Object.fromEntries(
        rows
          .filter(
            ({ k }) =>
              owner === "admin" || k === "rev:queue" || k === "rev:readings",
          )
          .map(({ k, v }) => [k.slice(4), v]),
      );
    }
    async function profile(id) {
      if (id === "admin")
        return {
          id,
          name: "Temple staff",
          role: "admin",
          authMethod: "username",
          username,
        };
      if (!id) return null;
      if (id.startsWith("demo:"))
        return {
          id,
          name: "Demo",
          demo: true,
          phone: id.split(":")[1],
          role: "devotee",
          authMethod: "phone",
        };
      const u = await one("SELECT id,name,phone FROM users WHERE id=?", id);
      return pins.has(u?.phone)
        ? { ...u, role: "devotee", authMethod: "phone" }
        : null;
    }
    async function login(id) {
      const next = secret();
      await run(
        "DELETE FROM sessions WHERE token=? OR expires<=?",
        token,
        time,
      );
      await run(
        "INSERT INTO sessions VALUES (?,?,?)",
        sessionHash(next),
        id,
        time + 86400000,
      );
      cookie(next);
      return await profile(id);
    }
    if (route === "me") return await profile(owner);
    if (route === "demo") {
      // A public example code only creates a fresh sandbox, never an assigned account.
      const phone = field(b.phone, 16);
      requireThat(
        demoPhones.has(phone) && matches(b.token, demoPhones.get(phone)),
        "Invalid demo PIN.",
      );
      const bucket = "demo:" + peer;
      await checkLimit(bucket, 20, time);
      await failedAttempt(bucket, time);
      await run("DELETE FROM demo_passes WHERE expires<=?", time);
      return login("demo:" + phone + ":" + secret());
    }
    if (route === "logout") {
      if (demo) await run("DELETE FROM demo_passes WHERE owner=?", owner);
      await run("DELETE FROM sessions WHERE token=?", token);
      cookie("");
      return null;
    }
    if (route === "otp" || route === "verify") {
      const phone = field(b.phone, 16);
      requireThat(
        pins.has(phone),
        "Use one of the five assigned mobile numbers.",
      );
      await checkLimit(phone, 5, time);
      if (route === "otp") {
        await run("DELETE FROM codes WHERE expires<=?", time);
        await run(
          "INSERT INTO codes VALUES (?,'pending',?,5) ON CONFLICT(phone) DO UPDATE SET code='pending',expires=excluded.expires,tries=5",
          phone,
          time + 120000,
        );
        return production ? {} : { demoCode: pins.get(phone) };
      }
      const old = await one(
        "SELECT expires,tries FROM codes WHERE phone=? AND code='pending'",
        phone,
      );
      requireThat(
        old && old.expires > time && old.tries > 0,
        "Start sign-in again.",
      );
      if (!matches(b.token, pins.get(phone))) {
        await run("UPDATE codes SET tries=tries-1 WHERE phone=?", phone);
        await failedAttempt(phone, time);
        return new Problem("Incorrect code.");
      }
      await run("DELETE FROM auth_failures WHERE bucket=?", phone);
      const name = field(b.name || "Devotee");
      await run("DELETE FROM codes WHERE phone=?", phone);
      await run(
        "INSERT INTO users(id,name,phone) VALUES (?,?,?) ON CONFLICT(phone) DO NOTHING",
        secret(),
        name,
        phone,
      );
      if (name !== "Devotee")
        await run("UPDATE users SET name=? WHERE phone=?", name, phone);
      return await login(
        (await one("SELECT id FROM users WHERE phone=?", phone)).id,
      );
    }
    if (route === "admin") {
      const bucket = "admin:" + peer;
      await checkLimit(bucket, 10, time);
      const supplied =
        typeof b.username === "string" ? b.username.trim().toLowerCase() : "";
      if (!matches(b.password, password) || supplied !== username) {
        await failedAttempt(bucket, time);
        return new Problem("Username or password is incorrect.");
      }
      await run("DELETE FROM auth_failures WHERE bucket=?", bucket);
      await audit("Staff signed in");
      return await login("admin");
    }
    if (route === "login" || route === "signup")
      throw new Problem("Use your assigned mobile number.");
    if (route === "contact") {
      requireThat(!demo, "Use your private PIN to send a real enquiry.");
      requireThat(owner, "Sign in to submit your enquiry.");
      const key = "message:" + owner;
      requireThat(
        !(await get(key)) || time - Number(await get(key)) >= 15000,
        "Please wait a few seconds before sending another enquiry.",
      );
      await set(key, String(time));
      await run(
        "INSERT INTO enquiries(name,email,message,created) VALUES(?,?,?,?)",
        field(b.name, 100),
        emailOf(b.email),
        field(b.message, 4000),
        time,
      );
      return {};
    }
    if (route === "readings")
      return await all(`WITH latest AS (
        SELECT zone, max(captured_at) AS captured_at FROM readings GROUP BY zone
      ), recent AS (
        SELECT * FROM readings ORDER BY captured_at DESC LIMIT 200
      )
      SELECT * FROM recent UNION
      SELECT r.* FROM readings r JOIN latest USING(zone,captured_at)
      ORDER BY captured_at DESC`);
    const paused = (await get("paused")) === "1";
    const called = await one("SELECT number FROM passes WHERE stage='called'");
    const staff = owner === "admin";
    if (demo && ["queue", "join", "cancel"].includes(route)) {
      const pass = JSON.parse(
        (await one("SELECT data FROM demo_passes WHERE owner=?", owner))
          ?.data || "null",
      );
      if (route === "queue")
        return {
          viewer: owner,
          passes: pass ? [pass] : [],
          paused: false,
          ahead: 0,
          count: 0,
          notice: (await get("notice")) || "",
          line: [],
        };
      if (route === "cancel") {
        requireThat(pass && pass.number === b.number);
        await run("DELETE FROM demo_passes WHERE owner=?", owner);
      } else {
        requireThat(
          !pass &&
            Number.isInteger(b.partySize) &&
            b.partySize >= 1 &&
            b.partySize <= 6 &&
            ["General", "Senior Priority"].includes(b.lane),
        );
        const sample = {
          number: 1,
          label: field(b.label, 40),
          partySize: b.partySize,
          lane: b.lane,
          stage: "waiting",
          created: time,
        };
        await run(
          "INSERT INTO demo_passes VALUES (?,?,?)",
          owner,
          JSON.stringify(sample),
          time + 86400000,
        );
      }
      return { demo: true };
    }
    if (route === "queue") {
      const passes =
        owner && !staff
          ? await all(
              "SELECT * FROM passes WHERE owner=? ORDER BY number DESC LIMIT 20",
              owner,
            )
          : [];
      const count = (
        await one(
          "SELECT CAST(count(*) AS INTEGER) n FROM passes WHERE stage='waiting'",
        )
      ).n;
      const ahead =
        passes[0]?.stage === "waiting"
          ? (
              await one(
                "SELECT CAST(count(*) AS INTEGER) n FROM passes WHERE " +
                  active +
                  " AND number<?",
                passes[0].number,
              )
            ).n
          : 0;
      return {
        viewer: owner ?? null,
        passes,
        paused,
        ahead,
        count,
        called: called?.number,
        notice: (await get("notice")) || "",
        line: staff
          ? await all(
              'SELECT number,label,lane,"partySize",stage,created FROM passes WHERE ' +
                active +
                " ORDER BY number",
            )
          : [],
      };
    }
    if (route === "join" || route === "cancel") {
      requireThat(owner && !staff, "Please sign in as a visitor.");
      if (route === "join") {
        requireThat(!paused, "Queue is paused.");
        requireThat(
          !(await one(
            "SELECT 1 FROM passes WHERE owner=? AND " + active,
            owner,
          )),
          "Pass already active.",
        );
        requireThat(
          Number.isInteger(b.partySize) &&
            b.partySize >= 1 &&
            b.partySize <= 6 &&
            ["General", "Senior Priority"].includes(b.lane),
        );
        await run(
          "INSERT INTO passes(owner,label,\"partySize\",lane,stage,qr,created) VALUES (?,?,?,?,'waiting',?,?)",
          owner,
          field(b.label, 40),
          b.partySize,
          b.lane,
          secret(),
          time,
        );
      } else {
        const changed = await run(
          "UPDATE passes SET stage='cancelled' WHERE owner=? AND number=? AND " +
            active,
          owner,
          Number(b.number),
        );
        requireThat(changed.changes === 1, "This pass is no longer active.");
      }
      return {};
    }
    requireThat(staff, "Staff sign in required.");
    if (route === "report")
      return {
        history: await all(
          "SELECT action,created FROM history ORDER BY " +
            rowId +
            " DESC LIMIT 50",
        ),
        messages: await all(
          "SELECT name,email,message,created FROM enquiries ORDER BY " +
            rowId +
            " DESC LIMIT 50",
        ),
        traffic: await all(
          'SELECT created,"partySize",stage FROM passes WHERE created>? ORDER BY created',
          time - 30 * 86400000,
        ),
      };
    if (route === "drills") {
      if (b.list) {
        requireThat(
          Array.isArray(b.list) && b.list.length > 0 && b.list.length <= 30,
        );
        requireThat(
          ((await get("drills")) || "null") ===
            JSON.stringify(b.previous ?? null),
          "Drill updated on another device. Please retry.",
        );
        for (const item of b.list) {
          requireThat(
            item && ["Open Drill", "Acknowledged"].includes(item.status),
          );
          for (const key of [
            "id",
            "title",
            "severity",
            "zone",
            "time",
            "assignedTeam",
            "summary",
            "actionGuide",
          ])
            field(item[key], 500);
        }
        await set("drills", JSON.stringify(b.list));
        await audit("Drill assignments updated");
      }
      return JSON.parse((await get("drills")) || "null");
    }
    if (route === "publish") {
      const zone = field(b.zone),
        ts = b.captured_at === undefined ? time : Date.parse(b.captured_at);
      requireThat(zones.has(zone), "Choose a known zone.");
      requireThat(
        Number.isInteger(b.people) &&
          b.people >= 0 &&
          b.people <= (parkingLimits.get(zone) ?? 100000) &&
          Number.isFinite(ts) &&
          ts <= time + 60000,
      );
      const date = new Date(ts).toISOString();
      requireThat(
        !(await one(
          "SELECT 1 FROM readings WHERE zone=? AND captured_at>=?",
          zone,
          date,
        )),
        "A newer reading exists.",
      );
      await run("INSERT INTO readings VALUES (?,?,?)", zone, date, b.people);
      await audit("Reviewed " + zone + " • " + b.people);
      return {};
    }
    if (route === "scan") {
      const pass = await one(
        'SELECT number,label,lane,"partySize",stage FROM passes WHERE qr=? AND ' +
          active,
        field(b.qr),
      );
      requireThat(pass, "Invalid or inactive pass.");
      await audit("Verified pass #" + pass.number);
      return pass;
    }
    requireThat(route === "control");
    const action = b.action;
    if (action === "notice") {
      requireThat(
        typeof b.text === "string" && b.text.trim().length <= 160,
        "Use a notice of up to 160 characters.",
      );
      await set(
        "notice",
        String(b.text || "")
          .trim()
          .slice(0, 160),
      );
    } else if (action === "pause" || action === "resume")
      await set("paused", action === "pause" ? "1" : "0");
    else if (action === "next") {
      requireThat(
        !paused && !called,
        "Resume or finish the current pass first.",
      );
      const next = await one(
        "SELECT number FROM passes WHERE stage='waiting' ORDER BY number LIMIT 1",
      );
      requireThat(next, "No waiting passes.");
      await run("UPDATE passes SET stage='called' WHERE number=?", next.number);
    } else {
      requireThat(
        ["served", "skipped"].includes(action) &&
          called &&
          called.number === b.number,
        "Pass changed. Refresh and retry.",
      );
      await run(
        "UPDATE passes SET stage=? WHERE number=?",
        action,
        called.number,
      );
    }
    await audit("Queue • " + action + " #" + (b.number || ""));
    return {};
  }
  const changes = new Map([
    ["join", "queue"],
    ["cancel", "queue"],
    ["control", "queue"],
    ["publish", "readings"],
    ["scan", "report"],
    ["contact", "report"],
    ["drills", "drills"],
  ]);
  const handler = async (req, res) => {
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Cache-Control", "no-store");
    try {
      if (req.method === "GET" && req.url === "/health") {
        await store.transaction(false, ({ one }) =>
          one("SELECT 1 FROM settings LIMIT 1"),
        );
        res.end(JSON.stringify({ ok: true }));
        return;
      }
      if (req.headers.origin)
        requireThat(
          publicOrigin
            ? req.headers.origin === publicOrigin
            : new URL(req.headers.origin).host === req.headers.host,
        );
      const token =
        req.headers.cookie?.match(/(?:^|; *)sompath=([a-f0-9]+)/)?.[1] || "";
      if (req.method === "GET" && req.url === "/events") {
        if (!live) {
          res.statusCode = 204;
          res.end();
          return;
        }
        const staff =
          !!token &&
          !!(await store.transaction(false, ({ one }) =>
            one(
              "SELECT 1 FROM sessions WHERE token=? AND owner='admin' AND expires>?",
              sessionHash(token),
              now(),
            ),
          ));
        return live.open(res, staff);
      }
      requireThat(
        req.method === "POST" &&
          req.headers["content-type"] === "application/json",
      );
      let s = "";
      req.setEncoding("utf8");
      for await (const chunk of req) {
        s += chunk;
        requireThat(s.length < 32000);
      }
      const route = req.url.slice(1);
      let body;
      try {
        body = JSON.parse(s);
      } catch {
        throw new Problem("Invalid JSON.");
      }
      requireThat(body && typeof body === "object" && !Array.isArray(body));
      const topic =
        route === "drills" && !body.list ? null : changes.get(route);
      let cookie;
      const execute = (db) =>
        handle(
          db,
          route,
          body,
          token,
          (value) => {
            cookie = value;
          },
          (process.env.VERCEL && req.headers["x-real-ip"]) ||
            (process.env.SOMPATH_TRUST_PROXY === "1" &&
              req.headers["x-real-ip"]) ||
            req.socket?.remoteAddress ||
            "local",
        );
      const read =
        ["me", "sync", "queue", "readings", "report"].includes(route) ||
        (route === "drills" && !body.list);
      const result = await store.transaction(!read, async (db) => {
        const response = await execute(db);
        if (topic && !response?.demo)
          await db.run(
            "INSERT INTO settings VALUES (?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v",
            "rev:" + topic,
            secret(),
          );
        return response;
      });
      // Incorrect attempts must commit their rate limits before reporting failure.
      if (result instanceof Problem) throw result;
      if (cookie !== undefined)
        res.setHeader(
          "Set-Cookie",
          "sompath=" +
            cookie +
            "; Path=/; HttpOnly; SameSite=Lax; Max-Age=" +
            (cookie ? 86400 : 0) +
            (production ? "; Secure" : ""),
        );
      if (topic && !result?.demo) live?.publish(topic);
      res.end(JSON.stringify(result));
    } catch (e) {
      res.statusCode = e instanceof Problem ? 400 : 500;
      res.end(
        JSON.stringify({
          error: e instanceof Problem ? e.message : "Service unavailable.",
        }),
      );
    }
  };
  handler.close = () => {
    live?.close();
    return store.close();
  };
  return handler;
}
