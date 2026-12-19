import { homedir, networkInterfaces } from "node:os";
import { createHash } from "node:crypto";
import { createReadStream, readFileSync, readdirSync, statSync } from "node:fs";
import { createServer } from "node:http";
import { extname, join } from "node:path";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";

const types = new Map(
  Object.entries({
    ".html": "text/html; charset=utf-8",
    ".js": "text/javascript; charset=utf-8",
    ".mjs": "text/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".webmanifest": "application/manifest+json",
    ".svg": "image/svg+xml",
    ".jpg": "image/jpeg",
    ".jpeg": "image/jpeg",
    ".webp": "image/webp",
    ".png": "image/png",
    ".ico": "image/x-icon",
    ".woff2": "font/woff2",
    ".glb": "model/gltf-binary",
    ".onnx": "application/octet-stream",
    ".wasm": "application/wasm",
    ".txt": "text/plain; charset=utf-8",
  }),
);

// Index the build once. Request paths never become filesystem paths.
function indexFiles(root) {
  const files = new Map();
  function walk(folder, prefix) {
    for (const entry of readdirSync(folder, { withFileTypes: true })) {
      if (entry.name.startsWith(".")) continue;
      const file = join(folder, entry.name);
      const url = prefix + entry.name;
      if (entry.isDirectory()) walk(file, url + "/");
      const type = types.get(extname(entry.name));
      if (!entry.isFile() || !type) continue;
      const { size, mtimeMs } = statSync(file);
      files.set(url, { file, type, size, etag: `W/"${size}-${mtimeMs}"` });
    }
  }
  walk(root, "/");
  if (!files.has("/index.html"))
    throw Error("Missing dist/index.html. Run npm run build first.");
  return files;
}

function policy(offline) {
  // Only the offline page has a small inline pass reader.
  const inline =
    offline &&
    readFileSync(offline.file, "utf8").match(
      /<script>([\s\S]*?)<\/script>/,
    )?.[1];
  const hash = inline
    ? " 'sha256-" +
      createHash("sha256")
        .update(inline.replace(/\r\n/g, "\n"))
        .digest("base64") +
      "'"
    : "";
  return [
    "default-src 'none'",
    "base-uri 'none'",
    "frame-ancestors 'none'",
    "form-action 'self'",
    "script-src 'self' 'wasm-unsafe-eval'" + hash,
    "worker-src 'self' blob:",
    "connect-src 'self' blob:",
    "manifest-src 'self'",
    "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
    "font-src 'self' https://fonts.gstatic.com",
    "img-src 'self' data: blob: https://*.tile.openstreetmap.org",
    "media-src 'self' blob:",
  ].join("; ");
}

export function createHandler(root, api) {
  const files = indexFiles(root);
  const mainPolicy = policy();
  const offlinePolicy = policy(files.get("/offline.html"));
  return async function handle(req, res) {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    res.setHeader("X-Frame-Options", "DENY");
    res.setHeader(
      "Permissions-Policy",
      "camera=(self), geolocation=(self), microphone=()",
    );
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("Content-Security-Policy", mainPolicy);
    const fail = (status, message) => {
      res.statusCode = status;
      res.setHeader("Content-Type", "text/plain; charset=utf-8");
      res.end(message);
    };

    try {
      const path = req.url.split("?", 1)[0];
      if (path.startsWith("/api/") || path === "/api") {
        req.url = path.slice(4) || "/";
        return await api(req, res);
      }
      if (!["GET", "HEAD"].includes(req.method)) {
        res.setHeader("Allow", "GET, HEAD");
        return fail(405, "Method not allowed");
      }
      const page = path === "/" || path === "/admin" || path === "/admin/";
      const item = files.get(page ? "/index.html" : path);
      if (!item) return fail(404, "Not found");
      if (path === "/offline.html")
        res.setHeader("Content-Security-Policy", offlinePolicy);
      res.setHeader("Content-Type", item.type);
      res.setHeader("ETag", item.etag);
      res.setHeader(
        "Cache-Control",
        path.startsWith("/assets/")
          ? "public, max-age=31536000, immutable"
          : "no-cache",
      );
      if (req.headers["if-none-match"] === item.etag) {
        res.statusCode = 304;
        return res.end();
      }
      res.setHeader("Content-Length", item.size);
      if (req.method === "HEAD") return res.end();
      await pipeline(createReadStream(item.file), res);
    } catch {
      if (res.destroyed) return;
      if (res.headersSent) return res.destroy();
      fail(500, "Service unavailable");
    }
  };
}

async function start() {
  const lan = process.argv.includes("--phone-demo");
  const demo = lan || process.argv.includes("--preview");
  process.env.NODE_ENV = demo ? "development" : "production";
  process.umask(0o077);
  if (!demo && !process.env.SOMPATH_ADMIN_PASSWORD) {
    try {
      process.loadEnvFile(join(homedir(), ".sompath", "production.env"));
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
  const host = lan ? "0.0.0.0" : process.env.HOST || "127.0.0.1";
  const port = Number(process.env.PORT || (demo ? 4173 : 8080));
  if (!Number.isInteger(port) || port < 1 || port > 65535)
    throw Error("Invalid PORT");
  if (!demo)
    for (const key of [
      "SOMPATH_ADMIN_USERNAME",
      "SOMPATH_ADMIN_PASSWORD",
      "SOMPATH_DEVOTEE_PINS",
    ]) {
      if (!process.env[key]?.trim())
        throw Error(`Set ${key} before starting SomPath.`);
    }

  const { createApi } = await import("./api.mjs");
  const dataDir = join(homedir(), ".sompath");
  if (!demo && !process.env.SOMPATH_DB) {
    const { mkdirSync } = await import("node:fs");
    mkdirSync(dataDir, { recursive: true, mode: 0o700 });
  }
  const api = createApi(
    process.env.SOMPATH_DB ||
      (demo ? undefined : join(dataDir, "production.sqlite")),
  );
  const root = fileURLToPath(new URL("../dist/", import.meta.url));
  const handle = createHandler(root, api);
  const streams = new Set();
  const server = createServer(
    { requestTimeout: 30000, headersTimeout: 15000 },
    (req, res) => {
      if (req.url.split("?", 1)[0] === "/api/events") {
        streams.add(res);
        res.once("close", () => streams.delete(res));
      }
      return handle(req, res);
    },
  );
  let draining = false;
  function stop() {
    if (draining) return;
    draining = true;
    const deadline = setTimeout(() => server.closeAllConnections(), 10000);
    deadline.unref();
    server.close(() => {
      clearTimeout(deadline);
      api.close();
    });
    // End persistent streams while allowing in-flight writes to finish.
    for (const stream of streams) stream.end();
  }
  process.once("SIGTERM", stop);
  process.once("SIGINT", stop);
  server.listen(port, host, () => {
    console.log(`SomPath listening on http://${host}:${port}/`);
    if (lan) {
      console.log(
        "Demo credentials and HTTP. Use only on a trusted private Wi-Fi network.",
      );
      for (const entry of Object.values(networkInterfaces()).flat()) {
        if (entry.family === "IPv4" && !entry.internal)
          console.log(`Phone link: http://${entry.address}:${port}/`);
      }
    }
  });
}

if (import.meta.main) await start();
