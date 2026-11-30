import { createServer, type Server } from "node:http";
import { once } from "node:events";
import { createClient } from "@supabase/supabase-js";
import { afterEach, expect, it, vi } from "vitest";
import { authWriteWithoutRedirect } from "./auth-write-fetch";

const servers: Server[] = [];
afterEach(async () => {
  await Promise.all(servers.splice(0).map(server => new Promise<void>((resolve, reject) => server.close(error => error ? reject(error) : resolve()))));
});

it("only adds the redirect restriction to PUT /auth/v1/user on the configured origin", async () => {
  const upstream = vi.fn<typeof fetch>().mockResolvedValue(new Response("ok"));
  const guarded = authWriteWithoutRedirect("https://supabase.example/", upstream);
  await guarded("https://supabase.example/auth/v1/user", { method: "PUT" });
  expect(upstream).toHaveBeenLastCalledWith("https://supabase.example/auth/v1/user", { method: "PUT", redirect: "error" });
  await guarded("https://supabase.example/auth/v1/user", { method: "GET" });
  expect(upstream).toHaveBeenLastCalledWith("https://supabase.example/auth/v1/user", { method: "GET" });
  await guarded("https://other.example/auth/v1/user", { method: "PUT" });
  expect(upstream).toHaveBeenLastCalledWith("https://other.example/auth/v1/user", { method: "PUT" });
});

it("prevents the pinned Auth SDK from following a 307 during a password update", async () => {
  let redirectedWrites = 0;
  const destination = createServer((req, res) => { redirectedWrites++; req.resume(); res.writeHead(200, { "content-type": "application/json" }); res.end(JSON.stringify({ id: "synthetic" })); });
  servers.push(destination); destination.listen(0, "127.0.0.1"); await once(destination, "listening");
  const destinationAddress = destination.address();
  if (!destinationAddress || typeof destinationAddress === "string") throw new Error("Local destination unavailable");
  let writes = 0;
  const source = createServer((req, res) => {
    req.resume();
    if (req.method === "PUT" && req.url === "/auth/v1/user") {
      writes++; res.writeHead(307, { location: `http://127.0.0.1:${destinationAddress.port}/user` }); res.end(); return;
    }
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify({ id: "00000000-0000-4000-8000-000000000001", aud: "authenticated", role: "authenticated", app_metadata: {}, user_metadata: {}, created_at: "2026-01-01T00:00:00Z" }));
  });
  servers.push(source); source.listen(0, "127.0.0.1"); await once(source, "listening");
  const sourceAddress = source.address();
  if (!sourceAddress || typeof sourceAddress === "string") throw new Error("Local source unavailable");
  const base = `http://127.0.0.1:${sourceAddress.port}`;
  const payload = Buffer.from(JSON.stringify({ sub: "00000000-0000-4000-8000-000000000001", exp: 4102444800 })).toString("base64url");
  const token = `eyJhbGciOiJIUzI1NiJ9.${payload}.${Buffer.from("synthetic-signature").toString("base64url")}`;
  const baseline = createClient(base, "synthetic-key", { auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  expect((await baseline.auth.setSession({ access_token: token, refresh_token: "synthetic" })).error).toBeNull();
  expect((await baseline.auth.updateUser({ password: "SyntheticPassword!123" })).error).toBeNull();
  expect(writes).toBe(1);
  expect(redirectedWrites).toBe(1);
  writes = 0; redirectedWrites = 0;
  const client = createClient(base, "synthetic-key", { global: { fetch: authWriteWithoutRedirect(base) }, auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false } });
  const session = await client.auth.setSession({ access_token: token, refresh_token: "synthetic" });
  expect(session.error).toBeNull();
  const result = await client.auth.updateUser({ password: "SyntheticPassword!123" });
  expect(result.error).not.toBeNull();
  expect(writes).toBe(1);
  expect(redirectedWrites).toBe(0);
});
