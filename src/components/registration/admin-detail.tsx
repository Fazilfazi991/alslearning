"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { date, Panel, request, Status } from "./admin-shared";
import { validAccountId } from "@/lib/account-validation";

type Application = { id: string; full_name: string; email: string; phone: string; qualification: string; institution: string; program_id: string; preferred_batch_id: string | null; notes: string | null; status: "pending" | "ready_for_approval" | "needs_information" | "approved" | "rejected"; created_at: string; consent_at?: string | null; student_id: string | null; invitation_status?: string | null; programs: { name: string; status: string } | null };
type Batch = { id: string; name: string; program_id: string; status: string; batch_code: string | null; max_students: number | null; reserved_seats: number; registration_default: boolean };
type Event = { id: string; kind: string; details: unknown; created_at: string };
type Detail = { application: Application; batches: Batch[]; programs: { id: string; name: string; status: string }[]; events: Event[]; identity_conflict: boolean };

export function RegistrationDetail({ id }: { id: string }) {
  const [data, setData] = useState<Detail | null>(null);
  const [loading, setLoading] = useState(true), [error, setError] = useState("");
  const load = useCallback(async () => {
    const next: Detail = await request(`/api/admin/registrations/${encodeURIComponent(id)}`);
    setData(next);
  }, [id]);
  useEffect(() => { let active = true; const timer = setTimeout(() => { void load().catch(e => { if (active) setError(e instanceof Error ? e.message : "Application could not be loaded."); }).finally(() => { if (active) setLoading(false); }); }, 0); return () => { active = false; clearTimeout(timer); }; }, [load]);
  const app = data?.application;
  const header = app?.notes?.match(/^\[ALS interests v1:([\da-f,-]+)\](?:\n|$)/);
  const ids = header?.[1].split(",") ?? [];
  const interests = ids.length && ids.every(validAccountId) ? ids.map(id => data?.programs.find(p => p.id === id)?.name ?? id) : [];
  const notes = header && interests.length ? app?.notes?.slice(header[0].length) : app?.notes;
  return <>
    <Link href="/admin/registrations" className="inline-flex min-h-11 items-center text-sm font-bold text-brand hover:underline">← All registrations</Link>
    {loading ? <p role="status" className="py-12 text-muted">Loading application…</p> : !app || !data ? <p role="alert" className="mt-4 rounded-lg bg-red-50 p-4 text-sm text-red-800">{error || "Application unavailable."}</p> : <>
      <header className="mb-6 mt-3 flex flex-wrap items-start justify-between gap-4"><div><p className="eyebrow">Student application</p><h1 className="mt-2 break-words text-[28px] font-bold tracking-tight">{app.full_name}</h1><p className="mt-2 text-sm text-muted">Received {date(app.created_at)}</p></div><Status value={app.status} /></header>
      {error && <p role="alert" className="mb-5 rounded-lg bg-red-50 p-4 text-sm text-red-800">{error}</p>}
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_360px]"><div className="grid gap-5">
        <Panel title="Application details">
          <dl className="mt-5 grid gap-x-6 gap-y-5 sm:grid-cols-2">{[["Full name", app.full_name], ["Email", app.email], ["Phone / WhatsApp", app.phone], ["Qualification", app.qualification], ["Institution", app.institution], ["Programs of interest", [app.programs?.name || app.program_id, ...interests].join("\n")], ["Preferred batch", data.batches.find(item => item.id === app.preferred_batch_id)?.name], ["Consent", app.consent_at ? date(app.consent_at) : "Not recorded"], ["Additional information", notes]].map(([label, value]) => <div key={label || ""}><dt className="text-xs font-semibold uppercase tracking-wide text-muted">{label}</dt><dd className="mt-1 whitespace-pre-wrap break-words text-sm leading-6">{value || "—"}</dd></div>)}</dl>
        </Panel>
        <Panel title="Review history">{data.events.length ? <ol className="mt-5 space-y-4">{data.events.map(event => <li key={event.id} className="border-l-2 border-brand/20 pl-4"><p className="text-sm font-semibold">{event.kind.replaceAll("_", " ")}</p><time className="text-xs text-muted" dateTime={event.created_at}>{date(event.created_at)}</time>{typeof event.details === "object" && event.details !== null && "reason" in event.details && typeof event.details.reason === "string" && <p className="mt-1 whitespace-pre-wrap text-sm text-muted">{event.details.reason}</p>}</li>)}</ol> : <p className="mt-4 text-sm text-muted">No review activity yet.</p>}</Panel>
      </div><div className="grid gap-5"><Panel title="Admission review">
        <p className="mt-3 text-sm">Intake only. Confirm the preferred program with the applicant. Enrollment and account invitations are paused.</p>
      </Panel></div></div>
    </>}
  </>;
}
