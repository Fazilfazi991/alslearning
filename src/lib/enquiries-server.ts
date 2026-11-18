import "server-only";
import { createClient } from "@supabase/supabase-js";
import { supabaseConfig } from "./supabase/config";
import type { EnquiryProgram } from "@/types/enquiries";

// Public admission writes use only the narrowly scoped service-only RPC below.
// This module must never enter a client component's import graph.
export function enquiryService() {
  const { url } = supabaseConfig();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("Enquiries are not configured.");
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}
export async function getPublicEnquiryPrograms(): Promise<EnquiryProgram[]> {
  let service: ReturnType<typeof enquiryService>;
  try { service = enquiryService(); }
  catch {
    console.error("[program-catalog] Supabase server configuration is missing or invalid");
    throw new Error("Course information is currently unavailable.");
  }
  const result = await service.from("programs").select("id,name,description").eq("status", "active").order("display_order").order("name");
  if (result.error) {
    // Do not log provider messages, URLs, or credentials. The code helps an
    // operator distinguish permissions/schema errors from an empty catalogue.
    console.error("[program-catalog] Supabase query failed", { code: result.error.code || "unknown" });
    throw new Error("Course information is currently unavailable.");
  }
  return result.data;
}
