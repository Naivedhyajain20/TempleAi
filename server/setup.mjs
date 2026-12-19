// Run once on the deployment host. Secrets never pass through Vite or stdout.
import { randomBytes, randomInt } from "node:crypto";
import { mkdirSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { demoPhones } from "../src/lib/demoPhones.mjs";

const dir = join(homedir(), ".sompath");
mkdirSync(dir, { recursive: true, mode: 0o700 });
const path = join(dir, "production.env");
const pins = new Set();
while (pins.size < demoPhones.size) {
  const pin = String(randomInt(100000, 1000000));
  if (![...demoPhones.values()].includes(pin)) pins.add(pin);
}
const settings = [
  "SOMPATH_ADMIN_USERNAME=admin",
  "SOMPATH_ADMIN_PASSWORD=" + randomBytes(24).toString("base64url"),
  "SOMPATH_DEVOTEE_PINS=" + [...pins].join(","),
  "",
];
try {
  writeFileSync(path, settings.join("\n"), { flag: "wx", mode: 0o600 });
  console.log("Private credentials saved at", path);
} catch (e) {
  if (e.code !== "EEXIST") throw e;
  console.log("Existing credentials preserved at", path);
}
