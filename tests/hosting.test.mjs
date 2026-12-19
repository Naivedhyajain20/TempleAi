import test from "node:test";
import assert from "node:assert/strict";

async function configFor(t, origin) {
  for (const [key, value] of Object.entries({
    VERCEL_ENV: "production",
    VERCEL_PROJECT_PRODUCTION_URL: "temple.example",
    SOMPATH_API_ORIGIN: origin,
  })) {
    const old = process.env[key];
    t.after(() => {
      if (old === undefined) delete process.env[key];
      else process.env[key] = old;
    });
    process.env[key] = value;
  }
  return (
    await import("../next.config.mjs?origin=" + encodeURIComponent(origin))
  ).default;
}

test("Next routes API calls and event streams before its local filesystem routes", async (t) => {
  const config = await configFor(t, "https://api.example");
  const routes = await config.rewrites();
  assert.deepEqual(routes.beforeFiles, [
    { source: "/api/:path*", destination: "https://api.example/api/:path*" },
  ]);
  const [policy] = await config.headers();
  assert.ok(
    policy.headers.some(
      (h) => h.key === "X-Frame-Options" && h.value === "DENY",
    ),
  );
});

for (const origin of [
  "",
  "http://api.example",
  "https://temple.example",
  "https://api.example/path",
]) {
  test("reject invalid production destination " + origin, async (t) => {
    await assert.rejects(configFor(t, origin), /HTTPS/);
  });
}
