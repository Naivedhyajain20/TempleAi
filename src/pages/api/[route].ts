import type { NextApiRequest, NextApiResponse } from "next";
import { createApi } from "../../../server/api.mjs";

import { postgresStore } from "../../../server/postgres.mjs";

export const config = {
  api: { bodyParser: false, externalResolver: true, responseLimit: false },
};
const runtime = globalThis as typeof globalThis & {
  sompathApi?: ReturnType<typeof createApi>;
};

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse,
) {
  if (typeof req.query.route !== "string") {
    res.status(400).json({ error: "Invalid route." });
    return;
  }
  try {
    if (!runtime.sompathApi) {
      if (process.env.VERCEL || process.env.DATABASE_URL) {
        runtime.sompathApi = createApi(
          undefined,
          Date.now,
          true,
          postgresStore(process.env.DATABASE_URL),
        );
      } else {
        runtime.sompathApi = createApi(process.env.SOMPATH_DB);
      }
    }
  } catch {
    res.setHeader("Cache-Control", "no-store");
    res
      .status(503)
      .json({ error: "SomPath is missing its server configuration." });
    return;
  }
  req.url = "/" + req.query.route;
  await runtime.sompathApi(req, res);
}
