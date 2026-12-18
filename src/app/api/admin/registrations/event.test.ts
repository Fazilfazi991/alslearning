import { expect, it, vi } from "vitest";
vi.mock("@/lib/admin-session", () => ({ adminSession: () => { throw Error("unexpected admin lookup"); } }));
import { POST as approve } from "./[id]/approve/route";
import { POST as invite } from "./[id]/invite/route";
import { POST as link } from "./[id]/link-existing/route";
import { PATCH as edit } from "./[id]/route";

it("blocks event mutations before any provider or user action", async () => {
  for(const action of [approve,invite,link,edit]) {
    const result=await action(new Request("https://als.example"),{params: Promise.resolve({id:crypto.randomUUID()})});
    expect(result.status).toBe(403);
    expect(await result.json()).toEqual({error:"Intake only. Enrollment and changes are paused."});
  }
});
