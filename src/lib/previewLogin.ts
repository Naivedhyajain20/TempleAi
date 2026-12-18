import { demoPhones } from "./demoPhones.mjs";
import type { Pass } from "../contexts/useVisitQueue";

const sessionKey = "sompath.preview.phone";
const adminSessionKey = "sompath.preview.admin";
const adminStateKey = "sompath.preview.admin.state";
// Public preview credentials only. Real deployments must use server authentication.
const previewAdminEmail = "admin@sompath.test";
const previewAdminPassword = "admin@sompath.test";
const adminPaths = [
  "me",
  "logout",
  "queue",
  "control",
  "scan",
  "report",
  "drills",
  "readings",
  "publish",
  "join",
  "cancel",
];
let pending: { phone: string; expires: number; tries: number } | undefined;

type AdminReading = { zone: string; captured_at: string; people: number };
type AdminState = {
  paused: boolean;
  notice: string;
  history: { created: number; action: string }[];
  messages: { created: number; name: string; email: string; message: string }[];
  readings: AdminReading[];
  drills: unknown[] | null;
};

export function previewPhone() {
  const phone = sessionStorage.getItem(sessionKey);
  return phone && demoPhones.has(phone) ? phone : null;
}

export function previewAdmin() {
  return sessionStorage.getItem(adminSessionKey) === "1";
}

function previewAdminProfile() {
  return {
    id: "preview-admin",
    name: "Temple staff",
    role: "admin",
    authMethod: "email",
    email: previewAdminEmail,
  };
}

function loadAdminState(): AdminState {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(adminStateKey) || "{}");
    return {
      paused: Boolean(parsed.paused),
      notice: typeof parsed.notice === "string" ? parsed.notice : "",
      history: Array.isArray(parsed.history) ? parsed.history : [],
      messages: Array.isArray(parsed.messages) ? parsed.messages : [],
      readings: Array.isArray(parsed.readings) ? parsed.readings : [],
      drills: Array.isArray(parsed.drills) ? parsed.drills : null,
    };
  } catch {
    return {
      paused: false,
      notice: "",
      history: [],
      messages: [],
      readings: [],
      drills: null,
    };
  }
}

function saveAdminState(state: AdminState) {
  sessionStorage.setItem(adminStateKey, JSON.stringify(state));
}

function recordAudit(state: AdminState, action: string) {
  state.history.unshift({ created: Date.now(), action });
  state.history = state.history.slice(0, 50);
}

function handlePreviewAdmin(path: string, body: Record<string, unknown>) {
  if (path === "me") return previewAdminProfile();
  if (path === "logout") {
    sessionStorage.removeItem(adminSessionKey);
    pending = undefined;
    return null;
  }
  if (path === "join" || path === "cancel")
    throw Error("Please sign in as a visitor.");
  const state = loadAdminState();
  if (path === "readings") return state.readings;
  if (path === "report")
    return {
      history: state.history,
      messages: state.messages,
      traffic: [],
    };
  if (path === "queue")
    return {
      passes: [],
      line: [],
      ahead: 0,
      count: 0,
      paused: state.paused,
      notice: state.notice,
    };
  if (path === "drills") {
    if (body.list !== undefined) {
      if (!Array.isArray(body.list) || body.list.length > 30)
        throw Error("Invalid request");
      state.drills = body.list;
      recordAudit(state, "Drill assignments updated");
      saveAdminState(state);
    }
    return state.drills;
  }
  if (path === "publish") {
    const zone = String(body.zone ?? "").trim();
    const ts = Date.parse(String(body.captured_at ?? ""));
    const people = Number(body.people);
    if (
      !zone ||
      zone.length > 80 ||
      !Number.isInteger(people) ||
      people < 0 ||
      people > 100000 ||
      !Number.isFinite(ts) ||
      ts > Date.now() + 60000
    )
      throw Error("Invalid request");
    const date = new Date(ts).toISOString();
    if (state.readings.some((r) => r.zone === zone && r.captured_at >= date))
      throw Error("A newer reading exists.");
    state.readings.push({ zone, captured_at: date, people });
    state.readings.sort((a, b) => b.captured_at.localeCompare(a.captured_at));
    state.readings = state.readings.slice(0, 200);
    recordAudit(state, "Reviewed " + zone + " • " + people);
    saveAdminState(state);
    return {};
  }
  if (path === "scan")
    throw Error("Preview mode cannot verify visitor QR passes.");
  if (path === "control") {
    const action = String(body.action ?? "");
    if (action === "notice") {
      state.notice = String(body.text ?? "")
        .trim()
        .slice(0, 160);
    } else if (action === "pause" || action === "resume") {
      state.paused = action === "pause";
    } else if (action === "next") {
      throw Error(
        state.paused
          ? "Resume or finish the current pass first."
          : "No waiting passes.",
      );
    } else {
      throw Error("Pass changed. Refresh and retry.");
    }
    recordAudit(state, "Queue • " + action + " #" + (body.number || ""));
    saveAdminState(state);
    return {};
  }
  throw Error("This feature requires the SomPath server.");
}

export function previewRequest(path: string, body: Record<string, unknown>) {
  if (path === "admin") {
    const email = String(body.email ?? "")
      .trim()
      .toLowerCase();
    const password = String(body.password ?? "");
    if (email !== previewAdminEmail || password !== previewAdminPassword)
      throw Error("Email or password is incorrect.");
    sessionStorage.removeItem(sessionKey);
    pending = undefined;
    sessionStorage.setItem(adminSessionKey, "1");
    const state = loadAdminState();
    recordAudit(state, "Staff signed in (preview)");
    saveAdminState(state);
    return previewAdminProfile();
  }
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
    sessionStorage.removeItem(adminSessionKey);
    sessionStorage.setItem(sessionKey, phone);
  }
  if (previewAdmin()) return handlePreviewAdmin(path, body);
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
  if (previewAdmin()) return adminPaths.includes(path);
  return (
    !!previewPhone() &&
    ["me", "logout", "queue", "join", "cancel"].includes(path)
  );
}

export function clearPreview() {
  pending = undefined;
  sessionStorage.removeItem(sessionKey);
  sessionStorage.removeItem(adminSessionKey);
}
