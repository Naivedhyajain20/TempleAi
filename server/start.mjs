import { homedir, networkInterfaces } from "node:os";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { createServer } from "node:http";
import next from "next";
import { postgresStore } from "./postgres.mjs";
import { createApi } from "./api.mjs";

const lan = process.argv.includes("--phone-demo");
const demo = lan || process.argv.includes("--preview");
process.env.NODE_ENV = "production";
process.umask(0o077);
const dataDir = join(homedir(), ".sompath");
if (!demo && !process.env.SOMPATH_ADMIN_PASSWORD) {
  try {
    process.loadEnvFile(join(dataDir, "production.env"));
  } catch (error) {
    if (error.code !== "ENOENT") throw error;
  }
}
const hostname = lan ? "0.0.0.0" : process.env.HOST || "127.0.0.1";
const port = Number(process.env.PORT || (demo ? 4173 : 8080));
if (!Number.isInteger(port) || port < 1 || port > 65535)
  throw Error("Invalid PORT");
if (!demo && !process.env.DATABASE_URL && !process.env.SOMPATH_DB) {
  mkdirSync(dataDir, { recursive: true, mode: 0o700 });
  process.env.SOMPATH_DB = join(dataDir, "production.sqlite");
}

// Validate credentials and open a single shared database and event feed before listening.
if (demo && process.env.DATABASE_URL)
  throw Error("Unset DATABASE_URL for a local demo.");
globalThis.sompathApi = createApi(
  process.env.SOMPATH_DB,
  Date.now,
  !demo,
  process.env.DATABASE_URL
    ? postgresStore(process.env.DATABASE_URL)
    : undefined,
);
const app = next({ dev: false, hostname, port });
await app.prepare();
const handle = app.getRequestHandler();
const server = createServer((req, res) => handle(req, res));
function stop() {
  server.close(() => app.close());
  globalThis.sompathApi.close();
  setTimeout(() => server.closeAllConnections(), 10000).unref();
}
process.once("SIGTERM", stop);
process.once("SIGINT", stop);
server.listen(port, hostname, () => {
  console.log(`SomPath listening on http://${hostname}:${port}/`);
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
