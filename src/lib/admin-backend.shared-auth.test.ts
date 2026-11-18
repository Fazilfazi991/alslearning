import { beforeEach, describe, expect, it, vi } from "vitest";
const mocks = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/lib/supabase/client", () => ({ createClient: () => ({ rpc: mocks.rpc }) }));
import { setFacultyActive } from "./admin-backend";

beforeEach(() => { vi.resetAllMocks(); mocks.rpc.mockResolvedValue({ data: { id: "teacher" }, error: null }); });
describe("faculty account status", () => {
  it("uses the coordinated status operation", async () => {
    await setFacultyActive("teacher", false);
    expect(mocks.rpc).toHaveBeenCalledWith("admin_update_managed_profile", { target: "teacher", expected_role: "teacher", desired: false, changes: {} });
  });
  it("does not report success without a confirmed row", async () => {
    mocks.rpc.mockResolvedValue({ data: null, error: null });
    await expect(setFacultyActive("teacher", false)).rejects.toThrow("could not be confirmed");
  });
});
