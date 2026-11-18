import "server-only";
import { registrationPasswordSetupAvailable } from "@/lib/registration-setup-availability";
import { randomUUID } from "node:crypto";
import { createAuthAdminClient } from "@/lib/supabase/admin";
import { makeRegistrationRecoveryGrant } from "@/lib/registration-setup-grant";
import { registrationSiteOrigin } from "@/lib/registration-site-origin";

/** Only call after the approved registration has been independently verified. */
export async function sendRegistrationInvitation(registrationId: string, studentId: string, email: string): Promise<"sent" | "failed" | "unknown" | "deferred"> {
  // Enable only after validating the invite template and identity immutability
  // guards in the target environment. Never fall back to a request Host header.
  // No attempt is made when delivery is intentionally disabled. The database
  // keeps its not_sent state so administrators can find and follow it up.
  if (!registrationPasswordSetupAvailable || process.env.REGISTRATION_INVITATION_ENABLED !== "true") return "deferred";
  if ((process.env.REGISTRATION_SETUP_SECRET?.length ?? 0) < 32) return "failed";
  const origin = registrationSiteOrigin();
  if (!origin) return "failed";
  const root = createAuthAdminClient(), attemptId = randomUUID();
  let claimMayHaveCommitted = false;
  try {
    const ready = await root.rpc("registration_invitation_safety_ready");
    if (ready.error || ready.data !== true) return "failed";
    const available = await root.rpc("registration_setup_invitation_available", { p_registration: registrationId, p_student: studentId });
    if (available.error || available.data !== true) return "deferred";
    claimMayHaveCommitted = true;
    const claim = await root.rpc("claim_registration_invitation_v2", { p_registration_id: registrationId, p_attempt_id: attemptId });
    if (claim.error) return "unknown";
    if (claim.data !== true) return "deferred";
    let sent: boolean | null = false;
    try {
      const user = await root.auth.admin.getUserById(studentId);
      if (!user.error && user.data.user?.id === studentId && user.data.user.email?.toLowerCase() === email.toLowerCase()) {
        if (!user.data.user.email_confirmed_at) {
          sent = null; // From dispatch onward, a timeout does not prove non-delivery.
          const invitation = await root.auth.admin.inviteUserByEmail(email, { redirectTo: new URL("/auth/callback", origin).toString() });
          if (!invitation.error && invitation.data.user?.id === studentId) sent = true;
        } else if (process.env.REGISTRATION_RECOVERY_ENABLED === "true") {
          // Recovery is enabled only after configuring a token-hash recovery
          // template. A signed parameter prevents public provider recovery
          // requests from being accepted as administrator-authorized setup.
          const redirect = new URL("/auth/callback", origin);
          const recovery = await root.rpc("registration_setup_recovery_for_invitation", { p_registration: registrationId, p_student: studentId });
          if (recovery.error || (recovery.data !== null && typeof recovery.data !== "string")) throw new Error("Recovery unavailable");
          redirect.searchParams.set("registration_recovery", makeRegistrationRecoveryGrant(registrationId, studentId, undefined, recovery.data ?? undefined));
          sent = null;
          const dispatched = await root.auth.resetPasswordForEmail(email, { redirectTo: redirect.toString() });
          if (!dispatched.error) sent = true;
        }
      }
    } catch { /* Preserve unknown if a provider request was dispatched. */ }
    const completed = await root.rpc("complete_registration_invitation_v2", { p_registration_id: registrationId, p_attempt_id: attemptId, p_succeeded: sent });
    if (completed.error || completed.data !== true) return "unknown";
    return sent === null ? "unknown" : sent ? "sent" : "failed";
  } catch { return claimMayHaveCommitted ? "unknown" : "failed"; }
}
