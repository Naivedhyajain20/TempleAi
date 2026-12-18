import type { RequestListener } from "node:http";
export function createApi(path?: string): RequestListener & { close(): void };
