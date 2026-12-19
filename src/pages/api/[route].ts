import type { NextApiRequest, NextApiResponse } from "next";
import { createApi } from "../../../server/api.mjs";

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
  if (process.env.VERCEL) {
    res.status(503).json({ error: "SomPath backend is unavailable." });
    return;
  }
  runtime.sompathApi ??= createApi(process.env.SOMPATH_DB);
  req.url = "/" + req.query.route;
  await runtime.sompathApi(req, res);
}
