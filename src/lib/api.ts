export async function api<T = void>(
  path: string,
  data: object = {},
): Promise<T> {
  const response = await fetch("/api/" + path, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(10000),
  });
  if (!response.headers.get("content-type")?.includes("application/json"))
    throw Error("Start the SomPath server with npm run dev.");
  const result = await response.json();
  if (!response.ok) throw Error(result.error || "Unable to complete request");
  return result;
}
