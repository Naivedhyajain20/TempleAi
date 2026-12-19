import test from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { Writable } from "node:stream";
import { createHandler } from "../server/start.mjs";

// Exercise the production request handler without opening a network port.
test("serves the built application, public assets and API from one origin", async (t) => {
  const root = mkdtempSync(join(tmpdir(), "sompath-dist-"));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  assert.throws(() => createHandler(root, null), /npm run build/);
  mkdirSync(join(root, "assets"));
  for (const [file, contents] of Object.entries({
    "index.html": "<h1>SomPath</h1>",
    "offline.html": "<script>showPass()</script>",
    "assets/demo-1234.wasm": "wasm",
    "sw.js": "// worker",
    ".private.txt": "private",
    "local.sqlite": "test",
  }))
    writeFileSync(join(root, file), contents);

  const handler = createHandler(root, (req, res) => {
    if (req.url === "/events")
      res.setHeader("Content-Type", "text/event-stream");
    res.end(req.method + " " + req.url);
  });

  async function request(url, method = "GET", headers = {}) {
    const response = { code: 200, headers: {}, text: "" };
    const stream = new Writable({
      write(chunk, _, callback) {
        response.text += chunk.toString();
        callback();
      },
    });
    stream.setHeader = (name, value) => (response.headers[name] = value);
    await handler({ url, method, headers }, stream);
    response.code = stream.statusCode ?? 200;
    return response;
  }

  const staff = await request("/admin?from=home");
  assert.equal(staff.text, "<h1>SomPath</h1>");
  assert.equal(staff.headers["Cache-Control"], "no-cache");
  assert.equal(staff.headers["X-Content-Type-Options"], "nosniff");
  assert.match(staff.headers["Content-Security-Policy"], /wasm-unsafe-eval/);
  assert.doesNotMatch(staff.headers["Content-Security-Policy"], /sha256/);
  assert.match(
    (await request("/offline.html")).headers["Content-Security-Policy"],
    /sha256/,
  );
  assert.equal((await request("/sw.js")).headers["Cache-Control"], "no-cache");
  assert.equal((await request("/", "HEAD")).text, "");
  assert.equal((await request("/", "POST")).code, 405);
  for (const path of ["/.private.txt", "/local.sqlite", "/assets/missing.js"]) {
    assert.equal((await request(path)).code, 404);
  }
  const wasm = await request("/assets/demo-1234.wasm");
  assert.equal(wasm.headers["Content-Type"], "application/wasm");
  assert.match(wasm.headers["Cache-Control"], /immutable/);
  const cached = await request("/assets/demo-1234.wasm", "GET", {
    "if-none-match": wasm.headers.ETag,
  });
  assert.equal(cached.code, 304);
  assert.equal(cached.text, "");
  assert.equal((await request("/api/me", "POST")).text, "POST /me");
  const events = await request("/api/events?retry=1");
  assert.equal(events.text, "GET /events");
  assert.equal(events.headers["Content-Type"], "text/event-stream");
  assert.equal(events.headers["Cache-Control"], "no-store");
});
