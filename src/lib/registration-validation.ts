import { validAccountEmail, validAccountId } from "./account-validation";

export type RegistrationApplication = {
  fullName: string;
  email: string;
  phone: string;
  qualification: string;
  institution: string;
  programId: string;
  programIds: string[];
  preferredBatchId: string | null;
  notes: string | null;
  consent: true;
  requestId: string;
};

const fields = new Set(["fullName", "email", "phone", "qualification", "institution", "programId", "programIds", "preferredBatchId", "notes", "consent", "requestId", "website"]);

/** Shared validation is repeated at the trusted server boundary. */
export function validateRegistration(body: Record<string, unknown>) {
  const errors: Record<string, string> = {};
  const read = (name: string) => typeof body[name] === "string" ? (body[name] as string).trim() : "";
  const fullName = read("fullName"), email = read("email").toLowerCase();
  const phone = read("phone").replace(/[\s().-]/g, "");
  const qualification = read("qualification"), institution = read("institution");
  const rawPrograms = body.programIds === undefined ? [read("programId")] : body.programIds;
  const programIds = Array.isArray(rawPrograms) ? rawPrograms.filter((id): id is string => typeof id === "string").map(id => id.trim().toLowerCase()).sort() : [];
  const programId = programIds[0] || "", preferredBatchId = read("preferredBatchId"), notes = read("notes"), requestId = read("requestId");
  if (Object.keys(body).some(key => !fields.has(key))) errors.form = "The application contains an unsupported field.";
  if (fullName.length < 2 || fullName.length > 120) errors.fullName = "Enter your full name (2–120 characters).";
  if (!validAccountEmail(email)) errors.email = "Enter a valid email address.";
  if (!/^\+[1-9]\d{7,14}$/.test(phone)) errors.phone = "Include your country code, for example +91 98765 43210.";
  if (qualification.length < 2 || qualification.length > 160) errors.qualification = "Enter your qualification (2–160 characters).";
  if (institution.length < 2 || institution.length > 200) errors.institution = "Enter your institution (2–200 characters).";
  if (!Array.isArray(rawPrograms) || programIds.length !== rawPrograms.length || !programIds.length || programIds.length > 4 || new Set(programIds).size !== programIds.length || programIds.some(id => !validAccountId(id))) errors.programId = "Choose one or more available programs without duplicates.";
  if (body.preferredBatchId != null && body.preferredBatchId !== "" && (typeof body.preferredBatchId !== "string" || !validAccountId(preferredBatchId))) errors.preferredBatchId = "Choose an available batch or leave this blank.";
  if (body.notes != null && typeof body.notes !== "string") errors.notes = "Enter your additional information as text.";
  else if (/\[ALS interests/i.test(notes)) errors.notes = "Remove the reserved ALS interests label.";
  else if (registrationNotes(programIds, notes).length > 2000) errors.notes = "Please shorten your additional information.";
  if (body.consent !== true) errors.consent = "Please consent to ALS processing your application and contacting you.";
  if (!validAccountId(requestId)) errors.requestId = "Refresh the page and try again.";
  const value: RegistrationApplication = { fullName, email, phone, qualification, institution, programId, programIds, preferredBatchId: preferredBatchId || null, notes: notes || null, consent: true, requestId };
  return { errors, value: Object.keys(errors).length === 0 ? value : null };
}

// Keep the existing primary UUID and bind additional choices to the database request digest.
export function registrationNotes(ids: string[], notes: string | null) {
  return [(ids.length > 1 ? "[ALS interests v1:" + ids.slice(1).join(",") + "]" : ""), notes].filter(Boolean).join("\n");
}
