"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { registrationReadiness } from "@/lib/registration-readiness";
import { actionStyle, date, Panel, primaryStyle, request, setupStatus, Status } from "./admin-shared";
import { ExistingStudentApproval } from "./existing-student-approval";

type Application = { id: string; full_name: string; email: string; phone: string; qualification: string; institution: string; program_id: string; preferred_batch_id: string | null; notes: string | null; status: "pending" | "ready_for_approval" | "needs_information" | "approved" | "rejected"; created_at: string; consent_at?: string | null; student_id: string | null; invitation_status?: string | null; programs: { name: string; status: string } | null; student_registration_program_interests: { program_id: string; programs: { name: string; status: string } | null }[] };
type Batch = { id: string; name: string; program_id: string; status: string; batch_code: string | null; max_students: number | null; reserved_seats: number; registration_default: boolean };
type Event = { id: string; kind: string; details: unknown; created_at: string };
type Detail = { application: Application; batches: Batch[]; programs: { id: string; name: string; status: string }[]; events: Event[]; identity_conflict: boolean };
type Editable = Pick<Application, "full_name" | "email" | "phone" | "qualification" | "institution" | "program_id" | "preferred_batch_id" | "notes">;
type RecoveryState = "checking" | "clear" | "blocked" | "restricted" | "unavailable";

export function RegistrationDetail({ id }: { id: string }) {
  const [data, setData] = useState<Detail | null>(null), [batch, setBatch] = useState(""), [enrollmentProgram, setEnrollmentProgram] = useState(""), [editing, setEditing] = useState(false), [draft, setDraft] = useState<Editable | null>(null);
  const [reason, setReason] = useState(""), [loading, setLoading] = useState(true), [busy, setBusy] = useState(false), [error, setError] = useState(""), [notice, setNotice] = useState("");
  const [recoveryState, setRecoveryState] = useState<RecoveryState>("checking");
  const load = useCallback(async () => {
    const next: Detail = await request(`/api/admin/registrations/${encodeURIComponent(id)}`);
    setData(next);
    const app = next.application;
    setEnrollmentProgram("");
    setDraft({ full_name: app.full_name, email: app.email, phone: app.phone, qualification: app.qualification, institution: app.institution, program_id: app.program_id, preferred_batch_id: app.preferred_batch_id, notes: app.notes });
    const defaults = next.batches.filter(item => item.registration_default && item.program_id === app.program_id && item.status === "active" && item.batch_code && (item.max_students === null || item.reserved_seats < item.max_students));
    setBatch(defaults.length === 1 ? defaults[0].id : "");
  }, [id]);
  useEffect(() => { let active = true; const timer = setTimeout(() => { void load().catch(e => { if (active) setError(e instanceof Error ? e.message : "Application could not be loaded."); }).finally(() => { if (active) setLoading(false); }); }, 0); return () => { active = false; clearTimeout(timer); }; }, [load]);
  useEffect(() => {
    if (data?.application.status !== "approved") return;
    let active = true;
    const timer = setTimeout(() => {
      setRecoveryState("checking");
      void request(`/api/admin/registrations/${encodeURIComponent(id)}/setup-recovery`).then((result: unknown) => {
        if (!active) return;
        if (!result || typeof result !== "object" || !("operations" in result) || !Array.isArray(result.operations) || result.operations.some((item: unknown) => !item || typeof item !== "object" || !("state" in item) || typeof item.state !== "string" || !["issued", "claimed", "unknown", "provider_confirmed", "provider_rejected", "authorization_denied", "superseded"].includes(item.state)) || !("student_active" in result) || typeof result.student_active !== "boolean" || !("independently_banned" in result) || typeof result.independently_banned !== "boolean" || !("student_role" in result) || typeof result.student_role !== "string") { setRecoveryState("unavailable"); return; }
        setRecoveryState(result.operations.some((item: { state: string }) => item.state === "unknown" || item.state === "claimed") ? "blocked" : !result.student_active || result.independently_banned || result.student_role !== "student" ? "restricted" : "clear");
      }).catch(() => { if (active) setRecoveryState("unavailable"); });
    }, 0);
    return () => { active = false; clearTimeout(timer); };
  }, [id, data]);
  async function perform(path: string, method: string, body: unknown, message: string) {
    if (busy) return;
    setBusy(true); setError(""); setNotice("");
    try {
      const result = await request(path, method, body);
      setNotice(result.invitation === "deferred"
        ? "A new setup email was not requested. Check the application status and contact admissions support if another attempt is pending."
        : result.invitation === "unknown"
          ? "The setup email outcome is uncertain. Do not retry; contact admissions support."
        : result.invitation === "failed"
          ? "The setup email was not dispatched. Check configuration before retrying."
          : message);
      setEditing(false); setReason("");
      try { await load(); } catch { setError("The action was saved, but the application could not be refreshed. Reload before making another change."); }
    } catch (e) { setError(e instanceof Error ? e.message : "Action could not be completed."); }
    finally { setBusy(false); }
  }
  const app = data?.application;
  const missing = app ? [["full name", app.full_name], ["email", app.email], ["phone", app.phone], ["qualification", app.qualification], ["institution", app.institution], ["program", app.program_id], ["consent", app.consent_at]].filter(([, value]) => !value).map(([label]) => String(label)) : [];
  const readiness = app && data ? registrationReadiness({ status: app.status, programId: app.program_id, programActive: app.programs?.status === "active", selectedBatchId: batch || null, missingFields: missing, identityConflict: data.identity_conflict, batches: data.batches.map(item => ({ id: item.id, programId: item.program_id, status: item.status, batchCode: item.batch_code, maxStudents: item.max_students, reservedSeats: item.reserved_seats, approvedDefault: item.registration_default })) }) : null;
  const existingReadiness = app && data ? registrationReadiness({ status: app.status, programId: app.program_id, programActive: app.programs?.status === "active", selectedBatchId: batch || null, missingFields: missing, identityConflict: false, batches: data.batches.map(item => ({ id: item.id, programId: item.program_id, status: item.status, batchCode: item.batch_code, maxStudents: item.max_students, reservedSeats: item.reserved_seats, approvedDefault: item.registration_default })) }) : null;
  const terminal = app?.status === "approved" || app?.status === "rejected";
  return <>
    <Link href="/admin/registrations" className="inline-flex min-h-11 items-center text-sm font-bold text-brand hover:underline">← All registrations</Link>
    {loading ? <p role="status" className="py-12 text-muted">Loading application…</p> : !app || !data ? <p role="alert" className="mt-4 rounded-lg bg-red-50 p-4 text-sm text-red-800">{error || "Application unavailable."}</p> : <>
      <header className="mb-6 mt-3 flex flex-wrap items-start justify-between gap-4"><div><p className="eyebrow">Student application</p><h1 className="mt-2 break-words text-[28px] font-bold tracking-tight">{app.full_name}</h1><p className="mt-2 text-sm text-muted">Received {date(app.created_at)}</p></div><Status value={app.status} /></header>
      {error && <p role="alert" className="mb-5 rounded-lg bg-red-50 p-4 text-sm text-red-800">{error}</p>}{notice && <p role="status" className="mb-5 rounded-lg bg-blue-50 p-4 text-sm text-blue-900">{notice}</p>}
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_360px]"><div className="grid gap-5">
        <Panel title="Application details">
          {!editing ? <><dl className="mt-5 grid gap-x-6 gap-y-5 sm:grid-cols-2">{[["Full name", app.full_name], ["Email", app.email], ["Phone / WhatsApp", app.phone], ["Qualification", app.qualification], ["Institution", app.institution], ["Program", app.programs?.name], ["Preferred batch", data.batches.find(item => item.id === app.preferred_batch_id)?.name], ["Consent", app.consent_at ? date(app.consent_at) : "Not recorded"], ["Additional information", app.notes]].map(([label, value]) => <div key={label || ""}><dt className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</dt><dd className="mt-1 whitespace-pre-wrap break-words text-sm leading-6">{value || "—"}</dd></div>)}</dl>{!terminal && <button className={`${actionStyle} mt-6`} onClick={() => setEditing(true)}>Edit details</button>}</> : draft && <form className="mt-5 grid gap-4 sm:grid-cols-2" onSubmit={e => { e.preventDefault(); void perform(`/api/admin/registrations/${encodeURIComponent(id)}`, "PATCH", { action: "edit", changes: draft }, "Application details saved."); }}>
            {([ ["full_name", "Full name"], ["email", "Email"], ["phone", "Phone / WhatsApp"], ["qualification", "Qualification"], ["institution", "Institution"] ] as const).map(([key, label]) => <label key={key} className="text-sm font-semibold">{label}<input className="control" required value={draft[key]} onChange={e => setDraft({ ...draft, [key]: e.target.value })} /></label>)}
            <label className="text-sm font-semibold">Program<select className="control" value={draft.program_id} onChange={e => setDraft({ ...draft, program_id: e.target.value, preferred_batch_id: null })}>{data.programs.filter(program => (app.student_registration_program_interests || []).some(interest => interest.program_id === program.id)).map(program => <option key={program.id} value={program.id}>{program.name}{program.status !== "active" ? " (inactive)" : ""}</option>)}</select></label>
            <label className="text-sm font-semibold sm:col-span-2">Additional information<textarea className="control" rows={4} maxLength={2000} value={draft.notes || ""} onChange={e => setDraft({ ...draft, notes: e.target.value })} /></label>
            <div className="flex flex-wrap gap-3 sm:col-span-2"><button type="submit" className={primaryStyle} disabled={busy}>Save changes</button><button type="button" className={actionStyle} disabled={busy} onClick={() => setEditing(false)}>Cancel</button></div>
          </form>}
        </Panel>
        <Panel title="Programs of interest"><ul className="mt-4 space-y-2 text-sm">{(app.student_registration_program_interests || []).map(item => <li key={item.program_id}>{item.programs?.name || "Unavailable program"}{item.programs?.status !== "active" ? " (inactive)" : ""}</li>)}</ul><p className="mt-3 text-xs text-muted">Interests do not create enrollments.</p></Panel>
        <Panel title="Review history">{data.events.length ? <ol className="mt-5 space-y-4">{data.events.map(event => <li key={event.id} className="border-l-2 border-brand/20 pl-4"><p className="text-sm font-semibold">{event.kind.replaceAll("_", " ")}</p><time className="text-xs text-muted" dateTime={event.created_at}>{date(event.created_at)}</time>{typeof event.details === "object" && event.details !== null && "reason" in event.details && typeof event.details.reason === "string" && <p className="mt-1 whitespace-pre-wrap text-sm text-muted">{event.details.reason}</p>}</li>)}</ol> : <p className="mt-4 text-sm text-muted">No review activity yet.</p>}</Panel>
      </div><div className="grid gap-5"><Panel title="Admission review">
        {terminal ? <><p className="mt-4 text-sm leading-6 text-muted">{app.status === "approved" ? "This application has been approved." : "This application has been rejected."}</p>{app.status === "approved" && <p className="mt-3 text-sm font-semibold">{setupStatus(app.invitation_status)}</p>}{app.status === "approved" && app.student_id && <Link href={`/admin/students/${app.student_id}`} className={`${actionStyle} mt-4`}>Open student</Link>}{app.status === "approved" && app.invitation_status !== "not_required" && <>{recoveryState === "blocked" && <div role="status" className="mt-4 rounded-lg bg-amber-50 p-4 text-sm leading-6 text-amber-950"><p className="font-bold">Password update requires review</p><p className="mt-1">A previous password update has an unconfirmed outcome. Do not send another setup link. Contact admissions support to coordinate provider investigation and verify the student’s identity.</p></div>}{recoveryState === "restricted" && <p role="status" className="mt-4 text-sm text-muted">This account is not currently eligible for a setup link. Contact admissions support.</p>}{recoveryState === "unavailable" && <p role="status" className="mt-4 text-sm text-muted">Recovery status is unavailable. Contact admissions support before requesting another link.</p>}{recoveryState === "checking" && <p role="status" className="mt-4 text-sm text-muted">Checking recovery status…</p>}<p className="mt-3 text-xs leading-5 text-muted">Setup emails are requested only when email is configured. Delivery is not confirmed here. Check the delivery outcome before retrying. If the status remains pending, contact admissions support for reconciliation. Requests accepted earlier can be repeated after one hour.</p><button className={`${actionStyle} mt-3`} disabled={busy || app.invitation_status === "sending" || app.invitation_status === "unknown" || recoveryState !== "clear"} onClick={() => void perform(`/api/admin/registrations/${encodeURIComponent(id)}/invite`, "POST", {}, "Setup email requested. Delivery is not confirmed.")}>Send setup link</button></>}</> : <>
          <p className="mt-3 text-sm leading-6 text-muted">Approval creates a student record only after the admission checks pass. Capacity and identity are checked again when you approve. New students need a setup link before they can sign in; if email is unavailable, send the link after it is configured.</p>
          <label className="mt-5 block text-sm font-semibold">Enrollment program<select className="control" value={enrollmentProgram} onChange={e => setEnrollmentProgram(e.target.value)}><option value="">Choose an enrollment program</option>{data.programs.filter(program => program.status === "active" && (app.student_registration_program_interests || []).some(interest => interest.program_id === program.id)).map(program => <option key={program.id} value={program.id}>{program.name}</option>)}</select></label>
          {enrollmentProgram && enrollmentProgram !== app.program_id && <button type="button" className={`${actionStyle} mt-3`} disabled={busy || editing} onClick={() => void perform(`/api/admin/registrations/${encodeURIComponent(id)}`, "PATCH", { action: "edit", changes: { program_id: enrollmentProgram, preferred_batch_id: null } }, "Enrollment program saved. Select it and choose a batch to continue.")}>Save enrollment program</button>}
          <label className="mt-5 block text-sm font-semibold">Assign batch<select className="control" value={batch} onChange={e => setBatch(e.target.value)}><option value="">Choose a batch</option>{data.batches.map(item => <option key={item.id} value={item.id} disabled={item.status !== "active" || !item.batch_code || (item.max_students !== null && item.reserved_seats >= item.max_students)}>{item.name} · {item.reserved_seats}/{item.max_students ?? "unlimited"} seats reserved{item.status !== "active" ? " · inactive" : item.max_students !== null && item.reserved_seats >= item.max_students ? " · full" : !item.batch_code ? " · missing code" : ""}</option>)}</select></label>
          {readiness?.reasons.length ? <div className="mt-4 rounded-lg bg-amber-50 p-4 text-sm text-amber-950"><p className="font-bold">Before approval</p><ul className="mt-2 list-disc space-y-1 pl-5">{readiness.reasons.map(reasonText => <li key={reasonText}>{reasonText}</li>)}</ul></div> : <p className="mt-4 text-sm font-semibold text-green-800">Ready for final admission checks.</p>}
          <button className={`${primaryStyle} mt-5 w-full`} disabled={busy || editing || enrollmentProgram !== app.program_id || !readiness?.ready} onClick={() => void perform(`/api/admin/registrations/${encodeURIComponent(id)}/approve`, "POST", { batch_id: batch }, "Application approved. Setup email requested; delivery is not confirmed.")}>Approve application</button>
          {app.status === "pending" && <ExistingStudentApproval id={id} batchId={batch} eligible={existingReadiness?.ready === true} disabled={busy || editing || enrollmentProgram !== app.program_id} onApproved={load} />}
          <label className="mt-6 block text-sm font-semibold">Review note<textarea className="control" rows={3} maxLength={2000} value={reason} onChange={e => setReason(e.target.value)} placeholder="Explain what is needed or why the application is rejected" /></label>
          <div className="mt-3 grid gap-2"><button className={actionStyle} disabled={busy || !reason.trim()} onClick={() => void perform(`/api/admin/registrations/${encodeURIComponent(id)}`, "PATCH", { action: "needs_information", changes: { reason: reason.trim() } }, "Application marked as needing information.")}>Request information</button><button className={actionStyle} disabled={busy || !reason.trim()} onClick={() => void perform(`/api/admin/registrations/${encodeURIComponent(id)}`, "PATCH", { action: "rejected", changes: { reason: reason.trim() } }, "Application rejected.")}>Reject application</button></div>
        </>}
      </Panel></div></div>
    </>}
  </>;
}
