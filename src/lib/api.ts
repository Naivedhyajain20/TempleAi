// Every phone uses the same server. Never create a local session or pass on a failed request.
export async function api<T = void>(
  path: string,
  body: object = {},
): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  try {
    const response = await fetch("/api/" + path, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
      signal: controller.signal,
      cache: "no-store",
    });
    if (!response.headers.get("content-type")?.includes("application/json")) {
      throw Error(
        "Unable to reach SomPath. Open the shared server link and try again.",
      );
    }
    const result = await response.json();
    if (!response.ok)
      throw Error(result.error || "Unable to complete request.");
    return result;
  } catch (error) {
    if (
      controller.signal.aborted ||
      error instanceof TypeError ||
      error instanceof SyntaxError
    )
      throw Error(
        "Connection interrupted. Check your network and refresh before retrying.",
      );
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}
