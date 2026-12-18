import { clearPreview, previewRequest, shouldPreview } from "./previewLogin";

const previewFallback = (path: string) => path === "otp" || path === "admin";

export async function api<T = void>(
  path: string,
  data: object = {},
): Promise<T> {
  const body = data as Record<string, unknown>;
  if (shouldPreview(path, body)) return previewRequest(path, body) as T;
  let response: Response;
  try {
    response = await fetch("/api/" + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    if (previewFallback(path)) return previewRequest(path, body) as T;
    throw Error("SomPath server unavailable. Check your connection.");
  }
  if (!response.headers.get("content-type")?.includes("application/json")) {
    if (
      previewFallback(path) &&
      (response.ok || [404, 405, 501].includes(response.status))
    )
      return previewRequest(path, body) as T;
    throw Error("This feature requires the SomPath server.");
  }
  const result = await response.json();
  if (!response.ok) throw Error(result.error || "Unable to complete request");
  if (["otp", "verify", "admin", "login", "signup"].includes(path))
    clearPreview();
  return result;
}
