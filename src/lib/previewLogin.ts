import { demoPhones } from "./demoPhones.mjs";
import type { Pass } from "../contexts/useVisitQueue";

const sessionKey = "sompath.preview.phone";
let pending: { phone: string; expires: number; tries: number } | undefined;

export function previewPhone() {
  const phone = sessionStorage.getItem(sessionKey);
  return phone && demoPhones.has(phone) ? phone : null;
}

export function previewRequest(path: string, body: Record<string, unknown>) {
  const phone = String(body.phone ?? "");
  const code = demoPhones.get(phone);
  if (path === "otp" && code) {
    pending = { phone, expires: Date.now() + 120000, tries: 5 };
    return { demoCode: code };
  }
  if (path === "verify" && code) {
    if (
      !pending ||
      pending.phone !== phone ||
      pending.expires <= Date.now() ||
      pending.tries <= 0
    )
      throw Error("Request a new code.");
    pending.tries--;
    if (body.token !== code) throw Error("Incorrect code.");
    pending = undefined;
    sessionStorage.setItem(sessionKey, phone);
  }
  const current = previewPhone();
  if (!current)
    throw Error(
      path === "otp"
        ? "Server unavailable. Try a demo number such as +91 1234567890."
        : "This feature requires the SomPath server.",
    );
  if (path === "me" || path === "verify")
    return {
      id: "preview-" + current,
      name: "Demo visitor",
      phone: current,
      role: "devotee",
      authMethod: "demo-otp",
    };
  if (path === "logout") {
    sessionStorage.removeItem(sessionKey);
    pending = undefined;
    return null;
  }
  const key = "sompath.preview.passes." + current;
  const passes: Pass[] = JSON.parse(sessionStorage.getItem(key) || "[]");
  const active = passes.find((pass) => pass.stage === "waiting");
  if (path === "queue")
    return {
      passes,
      line: [],
      ahead: 0,
      count: active ? 1 : 0,
      paused: false,
      notice: "Preview only. Passes in this tab are not shared with staff.",
    };
  if (path === "join") {
    if (active) throw Error("Pass already active.");
    const label = String(body.label ?? "").trim();
    const partySize = Number(body.partySize);
    if (
      !label ||
      !Number.isInteger(partySize) ||
      partySize < 1 ||
      partySize > 6
    )
      throw Error("Enter a group name and size from 1 to 6.");
    passes.unshift({
      number: (passes[0]?.number ?? 0) + 1,
      label,
      partySize,
      lane: String(body.lane),
      created: Date.now(),
      stage: "waiting",
      qr: "preview-" + crypto.getRandomValues(new Uint32Array(4)).join("-"),
    });
  } else if (path === "cancel" && active && active.number === body.number) {
    active.stage = "cancelled";
  } else throw Error("This feature requires the SomPath server.");
  sessionStorage.setItem(key, JSON.stringify(passes.slice(0, 20)));
  return {};
}

export function shouldPreview(path: string, data: Record<string, unknown>) {
  if (path === "verify") return pending?.phone === data.phone;
  return (
    !!previewPhone() &&
    ["me", "logout", "queue", "join", "cancel"].includes(path)
  );
}

export function clearPreview() {
  pending = undefined;
  sessionStorage.removeItem(sessionKey);
}
