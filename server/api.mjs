import { createLiveFeed } from "./live.mjs";
import { demoPhones } from "../src/lib/demoPhones.mjs";
import { DatabaseSync } from "node:sqlite";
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
export function createApi(path = localPath(), now = Date.now, secure = process.env.NODE_ENV === "production") {
  const { production, username, password, pins, sessionHash } = credentials(secure);
  const publicOrigin = process.env.SOMPATH_PUBLIC_ORIGIN?.trim();
  if (publicOrigin && (!publicOrigin.startsWith("https://") ||
      new URL(publicOrigin).origin !== publicOrigin))
    throw Error("SOMPATH_PUBLIC_ORIGIN must be an HTTPS origin without a trailing slash.");
  const db = new DatabaseSync(path);
  db.exec(`
 PRAGMA journal_mode=WAL;
 PRAGMA busy_timeout=3000;
 CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,name TEXT,email TEXT UNIQUE,phone TEXT UNIQUE,password TEXT);
 CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,owner TEXT,expires INTEGER);
 CREATE TABLE IF NOT EXISTS auth_failures(bucket TEXT PRIMARY KEY,failures INTEGER,expires INTEGER);
 CREATE TABLE IF NOT EXISTS codes(phone TEXT PRIMARY KEY,code TEXT,expires INTEGER,tries INTEGER);
 CREATE TABLE IF NOT EXISTS passes(number INTEGER PRIMARY KEY AUTOINCREMENT,owner TEXT,label TEXT,partySize INTEGER,lane TEXT,stage TEXT,qr TEXT UNIQUE,created INTEGER);
 CREATE UNIQUE INDEX IF NOT EXISTS active ON passes(owner) WHERE stage IN ('waiting','called');
 CREATE UNIQUE INDEX IF NOT EXISTS only_one_called ON passes(stage) WHERE stage='called';
 CREATE INDEX IF NOT EXISTS passes_by_owner ON passes(owner,number DESC);
 CREATE INDEX IF NOT EXISTS passes_by_creation ON passes(created);
 CREATE INDEX IF NOT EXISTS passes_by_stage ON passes(stage,number);
 CREATE TABLE IF NOT EXISTS settings(k TEXT PRIMARY KEY,v TEXT);
 CREATE TABLE IF NOT EXISTS readings(zone TEXT,captured_at TEXT,people INTEGER,PRIMARY KEY(zone,captured_at));
 CREATE INDEX IF NOT EXISTS recent ON readings(captured_at DESC);
 CREATE TABLE IF NOT EXISTS enquiries(name TEXT,email TEXT,message TEXT,created INTEGER);
 CREATE TABLE IF NOT EXISTS history(action TEXT,created INTEGER);
 `);
  const live = createLiveFeed();
  const one = (sql, ...p) => db.prepare(sql).get(...p),
    all = (sql, ...p) => db.prepare(sql).all(...p),
    run = (sql, ...p) => db.prepare(sql).run(...p);
  const get = (k) => one("SELECT v FROM settings WHERE k=?", k)?.v;
  const set = (k, v) =>
    run("INSERT OR REPLACE INTO settings VALUES (?,?)", k, v);
  function checkLimit(bucket, max, time) {
    const record = one(
      "SELECT failures,expires FROM auth_failures WHERE bucket=?",
      bucket,
    );
    requireThat(
      !record || record.expires <= time || record.failures < max,
      "Too many attempts. Wait one minute and try again.",
    );
  }
  function failedAttempt(bucket, time) {
    run("DELETE FROM auth_failures WHERE expires<=?", time);
    run(
      `INSERT INTO auth_failures VALUES (?,1,?)
         ON CONFLICT(bucket) DO UPDATE SET failures=failures+1`,
      bucket,
      time + 60000,
    );
  }
  const audit = (action) =>
    run("INSERT INTO history VALUES (?,?)", action, now());
  const active = "stage IN ('called','waiting')";
  function handle(route, b, rawToken, cookie, peer) {
    const token = sessionHash(rawToken);
    const time = now();
    const owner = one(
      "SELECT owner FROM sessions WHERE token=? AND expires>?",
      token,
      time,
    )?.owner;
    function profile(id) {
      if (id === "admin")
        return {
          id,
          name: "Temple staff",
          role: "admin",
          authMethod: "username",
          username,
        };
      if (!id) return null;
      const u = one("SELECT id,name,phone FROM users WHERE id=?", id);
      return pins.has(u?.phone)
        ? { ...u, role: "devotee", authMethod: "phone" }
        : null;
    }
    function login(id) {
      const next = secret();
      run("DELETE FROM sessions WHERE token=? OR expires<=?", token, time);
      run(
        "INSERT INTO sessions VALUES (?,?,?)",
        sessionHash(next),
        id,
        time + 86400000,
      );
      cookie(next);
      return profile(id);
    }
    if (route === "me") return profile(owner);
    if (route === "logout") {
      run("DELETE FROM sessions WHERE token=?", token);
      cookie("");
      return null;
    }
    if (route === "otp" || route === "verify") {
      const phone = field(b.phone, 16);
      requireThat(
        pins.has(phone),
        "Use one of the five assigned mobile numbers.",
      );
      checkLimit(phone, 5, time);
      if (route === "otp") {
        run("DELETE FROM codes WHERE expires<=?", time);
        run(
          "INSERT OR REPLACE INTO codes VALUES (?,'pending',?,5)",
          phone,
          time + 120000,
        );
        return production ? {} : { demoCode: pins.get(phone) };
      }
      const old = one(
        "SELECT expires,tries FROM codes WHERE phone=? AND code='pending'",
        phone,
      );
      requireThat(
        old && old.expires > time && old.tries > 0,
        "Start sign-in again.",
      );
      if (!matches(b.token, pins.get(phone))) {
        run("UPDATE codes SET tries=tries-1 WHERE phone=?", phone);
        failedAttempt(phone, time);
        throw new Problem("Incorrect code.");
      }
      run("DELETE FROM auth_failures WHERE bucket=?", phone);
      const name = field(b.name || "Devotee");
      run("DELETE FROM codes WHERE phone=?", phone);
      run(
        "INSERT OR IGNORE INTO users(id,name,phone) VALUES (?,?,?)",
        secret(),
        name,
        phone,
      );
      if (name !== "Devotee")
        run("UPDATE users SET name=? WHERE phone=?", name, phone);
      return login(one("SELECT id FROM users WHERE phone=?", phone).id);
    }
    if (route === "admin") {
      const bucket = "admin:" + peer;
      checkLimit(bucket, 10, time);
      const supplied =
        typeof b.username === "string" ? b.username.trim().toLowerCase() : "";
      if (!matches(b.password, password) || supplied !== username) {
        failedAttempt(bucket, time);
        throw new Problem("Username or password is incorrect.");
      }
      run("DELETE FROM auth_failures WHERE bucket=?", bucket);
      audit("Staff signed in");
      return login("admin");
    }
    if (route === "login" || route === "signup")
      throw new Problem("Use your assigned mobile number.");
    if (route === "contact") {
      requireThat(owner, "Sign in to submit your enquiry.");
      const key = "message:" + owner;
      requireThat(
        !get(key) || time - Number(get(key)) >= 15000,
        "Please wait a few seconds before sending another enquiry.",
      );
      set(key, String(time));
      run(
        "INSERT INTO enquiries VALUES(?,?,?,?)",
        field(b.name, 100),
        emailOf(b.email),
        field(b.message, 4000),
        time,
      );
      return {};
    }
    if (route === "readings")
      return all(`WITH latest AS (
        SELECT zone, max(captured_at) AS captured_at FROM readings GROUP BY zone
      ), recent AS (
        SELECT * FROM readings ORDER BY captured_at DESC LIMIT 200
      )
      SELECT * FROM recent UNION
      SELECT r.* FROM readings r JOIN latest USING(zone,captured_at)
      ORDER BY captured_at DESC`);
    const paused = get("paused") === "1";
    const called = one("SELECT number FROM passes WHERE stage='called'");
    const staff = owner === "admin";
    if (route === "queue") {
      const passes =
        owner && !staff
          ? all(
              "SELECT * FROM passes WHERE owner=? ORDER BY number DESC LIMIT 20",
              owner,
            )
          : [];
      const count = one(
        "SELECT count(*) n FROM passes WHERE stage='waiting'",
      ).n;
      const ahead =
        passes[0]?.stage === "waiting"
          ? one(
              "SELECT count(*) n FROM passes WHERE " + active + " AND number<?",
              passes[0].number,
            ).n
          : 0;
      return {
        viewer: owner ?? null,
        passes,
        paused,
        ahead,
        count,
        called: called?.number,
        notice: get("notice") || "",
        line: staff
          ? all(
              "SELECT number,label,lane,partySize,stage,created FROM passes WHERE " +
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
          !one("SELECT 1 FROM passes WHERE owner=? AND " + active, owner),
          "Pass already active.",
        );
        requireThat(
          Number.isInteger(b.partySize) &&
            b.partySize >= 1 &&
            b.partySize <= 6 &&
            ["General", "Senior Priority"].includes(b.lane),
        );
        run(
          "INSERT INTO passes(owner,label,partySize,lane,stage,qr,created) VALUES (?,?,?,?,'waiting',?,?)",
          owner,
          field(b.label, 40),
          b.partySize,
          b.lane,
          secret(),
          time,
        );
      } else {
        const changed = run(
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
        history: all("SELECT * FROM history ORDER BY rowid DESC LIMIT 50"),
        messages: all("SELECT * FROM enquiries ORDER BY rowid DESC LIMIT 50"),
        traffic: all(
          "SELECT created,partySize,stage FROM passes WHERE created>? ORDER BY created",
          time - 30 * 86400000,
        ),
      };
    if (route === "drills") {
      if (b.list) {
        requireThat(
          Array.isArray(b.list) && b.list.length > 0 && b.list.length <= 30,
        );
        requireThat(
          (get("drills") || "null") === JSON.stringify(b.previous ?? null),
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
        set("drills", JSON.stringify(b.list));
        audit("Drill assignments updated");
      }
      return JSON.parse(get("drills") || "null");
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
        !one(
          "SELECT 1 FROM readings WHERE zone=? AND captured_at>=?",
          zone,
          date,
        ),
        "A newer reading exists.",
      );
      run("INSERT INTO readings VALUES (?,?,?)", zone, date, b.people);
      audit("Reviewed " + zone + " • " + b.people);
      return {};
    }
    if (route === "scan") {
      const pass = one(
        "SELECT number,label,lane,partySize,stage FROM passes WHERE qr=? AND " +
          active,
        field(b.qr),
      );
      requireThat(pass, "Invalid or inactive pass.");
      audit("Verified pass #" + pass.number);
      return pass;
    }
    requireThat(route === "control");
    const action = b.action;
    if (action === "notice") {
      requireThat(
        typeof b.text === "string" && b.text.trim().length <= 160,
        "Use a notice of up to 160 characters.",
      );
      set(
        "notice",
        String(b.text || "")
          .trim()
          .slice(0, 160),
      );
    } else if (action === "pause" || action === "resume")
      set("paused", action === "pause" ? "1" : "0");
    else if (action === "next") {
      requireThat(
        !paused && !called,
        "Resume or finish the current pass first.",
      );
      const next = one(
        "SELECT number FROM passes WHERE stage='waiting' ORDER BY number LIMIT 1",
      );
      requireThat(next, "No waiting passes.");
      run("UPDATE passes SET stage='called' WHERE number=?", next.number);
    } else {
      requireThat(
        ["served", "skipped"].includes(action) &&
          called &&
          called.number === b.number,
        "Pass changed. Refresh and retry.",
      );
      run("UPDATE passes SET stage=? WHERE number=?", action, called.number);
    }
    audit("Queue • " + action + " #" + (b.number || ""));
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
        one("SELECT 1 FROM settings LIMIT 1");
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
        const staff =
          !!token &&
          !!one(
            "SELECT 1 FROM sessions WHERE token=? AND owner='admin' AND expires>?",
            sessionHash(token),
            now(),
          );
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
      const execute = () =>
        handle(
          route,
          body,
          token,
          (value) =>
            res.setHeader(
              "Set-Cookie",
              "sompath=" +
                value +
                "; Path=/; HttpOnly; SameSite=Lax; Max-Age=" +
                (value ? 86400 : 0) +
                (production ? "; Secure" : ""),
            ),
          (process.env.SOMPATH_TRUST_PROXY === "1" &&
            req.headers["x-real-ip"]) ||
            req.socket?.remoteAddress ||
            "local",
        );
      let result;
      if (topic) {
        db.exec("BEGIN IMMEDIATE");
        try {
          result = execute();
          db.exec("COMMIT");
        } catch (error) {
          if (db.isTransaction) db.exec("ROLLBACK");
          throw error;
        }
        live.publish(topic);
      } else result = execute();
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
    live.close();
    if (db.isOpen) db.close();
  };
  return handler;
}
