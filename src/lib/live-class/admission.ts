import "server-only";

export const LIVE_ADMISSION_HOLD_MESSAGE = "New live class activity is paused for Release A";

// The database hold is independent and must also be lifted by a reviewed migration.
export function liveAdmissionPaused() {
  return process.env.ALS_LIVE_ADMISSION_ENABLED !== "true";
}
