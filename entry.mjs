import { POST } from "../../src/app/api/internal/runtime21-cleanup/route";
import { authorizedWorkerTrigger } from "../../src/lib/live-class/worker-trigger";
import identity from "./api/identity.js";

// This Preview entry point has no database, SFU or class binding.
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "private, no-store");
  const env = process.env;
  if (env.VERCEL_ENV !== "preview" || env.VERCEL_TARGET_ENV !== "preview" ||
      req.headers.host !== env.VERCEL_URL || req.method !== "POST" ||
      req.url !== "/api/internal/runtime21-cleanup" ||
      Object.keys(env).some(k => k !== "ALS_WORKER_TRIGGER" &&
        /^(ALS_|CF_|SUPABASE_|DATABASE_URL|POSTGRES_URL)/.test(k))) return res.status(403).end();
  const request = new Request("https://" + req.headers.host + req.url,
    {method: "POST", headers: {authorization: req.headers.authorization ?? ""}});
  if (req.headers["x-als-challenge"] !== undefined) {
    if (!authorizedWorkerTrigger(request)) return res.status(401).end();
    return identity(req, res);
  }
  const result = await POST(request);
  return res.status(result.status).end();
}
