import type { RequestListener } from "node:http";
import type { postgresStore } from "./postgres.mjs";
export function createApi(
  path?: string,
  now?: () => number,
  secure?: boolean,
  store?: ReturnType<typeof postgresStore>,
): RequestListener & { close(): void | Promise<void> };
