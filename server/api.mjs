import { demoPhones } from "../src/lib/demoPhones.mjs";
import { DatabaseSync } from "node:sqlite";
import {
  randomBytes,
  randomInt,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";
import { mkdirSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
const secret = () => randomBytes(24).toString("hex");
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
export function createApi(path = localPath(), now = Date.now) {
  const db = new DatabaseSync(path);
  db.exec(`
 PRAGMA journal_mode=WAL;
 PRAGMA busy_timeout=3000;
 CREATE TABLE IF NOT EXISTS users(id TEXT PRIMARY KEY,name TEXT,email TEXT UNIQUE,phone TEXT UNIQUE,password TEXT);
 CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,owner TEXT,expires INTEGER);
 CREATE TABLE IF NOT EXISTS codes(phone TEXT PRIMARY KEY,code TEXT,expires INTEGER,tries INTEGER);
 CREATE TABLE IF NOT EXISTS passes(number INTEGER PRIMARY KEY AUTOINCREMENT,owner TEXT,label TEXT,partySize INTEGER,lane TEXT,stage TEXT,qr TEXT UNIQUE,created INTEGER);
 CREATE UNIQUE INDEX IF NOT EXISTS active ON passes(owner) WHERE stage IN ('waiting','called');
 CREATE TABLE IF NOT EXISTS settings(k TEXT PRIMARY KEY,v TEXT);
 CREATE TABLE IF NOT EXISTS readings(zone TEXT,captured_at TEXT,people INTEGER,PRIMARY KEY(zone,captured_at));
 CREATE TABLE IF NOT EXISTS enquiries(name TEXT,email TEXT,message TEXT,created INTEGER);
 CREATE TABLE IF NOT EXISTS history(action TEXT,created INTEGER);
 `);
  const one = (sql, ...p) => db.prepare(sql).get(...p),
    all = (sql, ...p) => db.prepare(sql).all(...p),
    run = (sql, ...p) => db.prepare(sql).run(...p);
  const get = (k) => one("SELECT v FROM settings WHERE k=?", k)?.v;
  const set = (k, v) =>
    run("INSERT OR REPLACE INTO settings VALUES (?,?)", k, v);
  const adminEmail =
    process.env.SOMPATH_ADMIN_EMAIL?.toLowerCase() || "admin@sompath.test";
  const password = process.env.SOMPATH_ADMIN_PASSWORD || "SomPath@2026";
  const audit = (action) =>
    run("INSERT INTO history VALUES (?,?)", action, now());
  const active = "stage IN ('called','waiting')";
  function handle(route, b, token, cookie) {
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
          authMethod: "email",
          email: adminEmail,
        };
      if (!id) return null;
      const u = one("SELECT id,name,email,phone FROM users WHERE id=?", id);
      return u
        ? { ...u, role: "devotee", authMethod: u.phone ? "demo-otp" : "email" }
        : null;
    }
    function login(id) {
      const next = secret();
      run("DELETE FROM sessions WHERE token=? OR expires<=?", token, time);
      run("INSERT INTO sessions VALUES (?,?,?)", next, id, time + 86400000);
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
      requireThat(/^\+[1-9]\d{7,14}$/.test(phone), "Enter a valid number.");
      const old = one("SELECT * FROM codes WHERE phone=?", phone);
      if (route === "otp") {
        let code = demoPhones.get(phone);
        if (!code) {
          do {
            code = String(randomInt(100000, 1000000));
          } while (code === old?.code);
        }
        run("DELETE FROM codes WHERE expires<=?", time);
        run(
          "INSERT OR REPLACE INTO codes VALUES (?,?,?,5)",
          phone,
          code,
          time + 120000,
        );
        return { demoCode: code };
      }
      requireThat(
        old && old.expires > time && old.tries > 0,
        "Request a new code.",
      );
      run("UPDATE codes SET tries=tries-1 WHERE phone=?", phone);
      requireThat(old.code === b.token, "Incorrect code.");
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
    if (["admin", "login", "signup"].includes(route)) {
      const email = emailOf(b.email);
      requireThat(
        typeof b.password === "string" &&
          b.password.length >= 6 &&
          b.password.length <= 128,
        "Use 6–128 characters.",
      );
      const invalid = "Email or password is incorrect.";
      if (route === "admin") {
        requireThat(email === adminEmail && password === b.password, invalid);
        audit("Staff signed in");
        return login("admin");
      }
      requireThat(email !== adminEmail, "Use staff sign in.");
      const existing = one(
        "SELECT id,password FROM users WHERE email=?",
        email,
      );
      const id = existing?.id || secret(),
        hash = scryptSync(b.password, id, 32);
      if (route === "signup") {
        requireThat(!existing, "Email already registered.");
        run(
          "INSERT INTO users(id,name,email,password) VALUES (?,?,?,?)",
          id,
          field(b.name),
          email,
          hash.toString("hex"),
        );
      } else
        requireThat(
          existing &&
            timingSafeEqual(hash, Buffer.from(existing.password, "hex")),
          invalid,
        );
      return login(id);
    }
    if (route === "contact") {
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
      return all("SELECT * FROM readings ORDER BY captured_at DESC LIMIT 200");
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
      } else
        run(
          "UPDATE passes SET stage='cancelled' WHERE owner=? AND number=? AND " +
            active,
          owner,
          Number(b.number),
        );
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
        requireThat(Array.isArray(b.list) && b.list.length <= 30);
        set("drills", JSON.stringify(b.list));
        audit("Drill assignments updated");
      }
      return JSON.parse(get("drills") || "null");
    }
    if (route === "publish") {
      const zone = field(b.zone),
        ts = Date.parse(b.captured_at);
      requireThat(
        Number.isInteger(b.people) &&
          b.people >= 0 &&
          b.people <= 100000 &&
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
    if (action === "notice")
      set(
        "notice",
        String(b.text || "")
          .trim()
          .slice(0, 160),
      );
    else if (action === "pause" || action === "resume")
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
  const handler = async (req, res) => {
    res.setHeader("Content-Type", "application/json");
    res.setHeader("Cache-Control", "no-store");
    try {
      requireThat(
        req.method === "POST" &&
          req.headers["content-type"] === "application/json",
      );
      if (req.headers.origin)
        requireThat(new URL(req.headers.origin).host === req.headers.host);
      let s = "";
      req.setEncoding("utf8");
      for await (const chunk of req) {
        s += chunk;
        requireThat(s.length < 32000);
      }
      const token =
        req.headers.cookie?.match(/(?:^|; *)sompath=([a-f0-9]+)/)?.[1] || "";
      const result = handle(req.url.slice(1), JSON.parse(s), token, (value) =>
        res.setHeader(
          "Set-Cookie",
          "sompath=" +
            value +
            "; Path=/; HttpOnly; SameSite=Lax; Max-Age=" +
            (value ? 86400 : 0),
        ),
      );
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
  handler.close = () => db.close();
  return handler;
}
