import test from "node:test";
import assert from "node:assert/strict";
import { postgresStore } from "../server/postgres.mjs";

test("Vercel uses built-in API routes, polling and security headers", async (t) => {
  const old = process.env.VERCEL;
  process.env.VERCEL = "1";
  t.after(() => {
    if (old === undefined) delete process.env.VERCEL;
    else process.env.VERCEL = old;
  });
  const config = (await import("../next.config.mjs")).default;
  assert.equal(config.rewrites, undefined);
  assert.equal(config.env.NEXT_PUBLIC_SOMPATH_POLL, "1");
  assert.ok(
    (await config.headers())[0].headers.some(
      (h) => h.key === "X-Frame-Options" && h.value === "DENY",
    ),
  );
});

test("missing or invalid PostgreSQL URL fails closed", () => {
  assert.throws(() => postgresStore(""), /DATABASE_URL/);
  assert.throws(() => postgresStore("https://example.org"), /PostgreSQL/);
});
