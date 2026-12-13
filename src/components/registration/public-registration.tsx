"use client";

import { FormNotice } from "@/components/legal/legal-links";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, CheckCircle2 } from "lucide-react";
import { validateRegistration } from "@/lib/registration-validation";
import type { EnquiryProgram } from "@/types/enquiries";
import styles from "./public-registration.module.css";
import { OwnershipProof, ownershipProofStorageKey } from "./ownership-proof";

type Answers = { fullName: string; email: string; phone: string; qualification: string; institution: string; programIds: string[]; preferredBatch: string; guardian: string; address: string; additional: string; consent: boolean };
const labels = ["Personal", "Education", "Program", "Review"];
const names = ["Your details", "Your education", "Choose your program", "Review your application"];
const stepFields = [["fullName", "email", "phone"], ["qualification", "institution"], ["programId", "notes"], ["consent"]];

export function PublicRegistration({ programs, unavailable, initialProgram }: { programs: EnquiryProgram[]; unavailable: boolean; initialProgram: string }) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<Answers>({ fullName: "", email: "", phone: "", qualification: "", institution: "", programIds: initialProgram ? [initialProgram] : [], preferredBatch: "", guardian: "", address: "", additional: "", consent: false });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState("");
  const [pending, setPending] = useState(false);
  const [success, setSuccess] = useState(false);
  const [ownershipRequestId, setOwnershipRequestId] = useState<string | null>(null);
  const [linkLoading, setLinkLoading] = useState(true);
  const [linkFailed, setLinkFailed] = useState(false);
  const [linkMessage, setLinkMessage] = useState("");
  const inFlight = useRef(false);
  const linkStarted = useRef(false), linkToken = useRef<string | null>(null);
  const requestId = useRef<string | null>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const [website, setWebsite] = useState("");
  useEffect(() => {
    if (window.location.hash) return;
    const timer = setTimeout(() => {
      try {
        const saved: unknown = JSON.parse(window.sessionStorage.getItem("als-registration-program-interests") || "null");
        if (Array.isArray(saved)) setAnswers(previous => ({ ...previous, programIds: saved.filter((id): id is string => typeof id === "string" && programs.some(item => item.id === id)) }));
      } catch { /* Storage is optional. */ }
    }, 0);
    return () => clearTimeout(timer);
  }, [programs]);
  useEffect(() => {
    if (linkStarted.current) return;
    linkStarted.current = true;
    async function loadLink() {
      const token = new URLSearchParams(window.location.hash.slice(1)).get("link");
      if (!token) return;
      // Fragment tokens never reach server access logs; clear it from the address
      // bar before any subsequent navigation and keep it only in this tab's memory.
      window.history.replaceState(window.history.state, "", window.location.pathname + window.location.search);
      if (!/^[A-Za-z0-9_-]{43}$/.test(token)) throw new Error("This link is invalid. Contact admissions for a new link.");
      const response = await fetch("/api/registrations/link", { method: "POST", headers: { "Content-Type": "application/json" }, cache: "no-store", referrerPolicy: "no-referrer", body: JSON.stringify({ token }) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "This link is unavailable. Contact admissions for a new link.");
      linkToken.current = token;
      setAnswers(previous => ({ ...previous, fullName: typeof data.fullName === "string" ? data.fullName : "", email: typeof data.email === "string" ? data.email : "", phone: typeof data.phone === "string" ? data.phone : "", programIds: typeof data.programId === "string" && programs.some(program => program.id === data.programId) ? [data.programId] : [] }));
      setLinkMessage("Your enquiry details have been added. Review and complete them below; keep this tab open until you submit.");
    }
    void loadLink().catch((error: unknown) => {
      setLinkFailed(true);
      setLinkMessage(error instanceof Error && error.message !== "Failed to fetch" ? error.message : "Link details could not be loaded. Please reopen the link or contact admissions.");
    }).finally(() => setLinkLoading(false));
  }, [programs]);
  const update = (key: keyof Answers, value: string | boolean) => { setAnswers(previous => ({ ...previous, [key]: value })); setErrors(previous => ({ ...previous, [key]: "" })); };
  const toggleProgram = (id: string) => { setAnswers(previous => { const programIds = previous.programIds.includes(id) ? previous.programIds.filter(item => item !== id) : [...previous.programIds, id]; try { window.sessionStorage.setItem("als-registration-program-interests", JSON.stringify(programIds)); } catch { /* Storage is optional. */ } return { ...previous, programIds }; }); setErrors(previous => ({ ...previous, programId: "" })); };
  const notes = [answers.preferredBatch && `Preferred batch: ${answers.preferredBatch.trim()}`, answers.guardian && `Guardian details: ${answers.guardian.trim()}`, answers.address && `Address: ${answers.address.trim()}`, answers.additional.trim()].filter(Boolean).join("\n");
  const payload = () => ({ fullName: answers.fullName, email: answers.email, phone: answers.phone, qualification: answers.qualification, institution: answers.institution, programIds: answers.programIds, preferredBatchId: null, notes, consent: answers.consent, requestId: requestId.current || "00000000-0000-4000-8000-000000000000", website });
  const move = (next: number) => { setStep(next); setFormError(""); window.requestAnimationFrame(() => heading.current?.focus()); };
  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (inFlight.current) return;
    const result = validateRegistration(payload());
    const relevant = Object.fromEntries(Object.entries(result.errors).filter(([key]) => stepFields[step].includes(key)));
    if (Object.keys(relevant).length) { setErrors(relevant); setFormError("Please check the highlighted fields."); return; }
    if (step < 3) { setErrors({}); move(step + 1); return; }
    if (!result.value) { setErrors(result.errors); const first = stepFields.findIndex(group => group.some(field => result.errors[field])); if (first >= 0) move(first); setFormError("Please check your application."); return; }
    requestId.current ||= crypto.randomUUID();
    inFlight.current = true; setPending(true); setFormError("");
    try {
      const response = await fetch("/api/registrations", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...payload(), ...(linkToken.current ? { linkToken: linkToken.current } : {}) }) });
      const data = await response.json();
      if (!response.ok || data.success !== true) {
        setErrors(data.errors || {}); setFormError(data.error || "Your application could not be saved. Please try again.");
        const first = stepFields.findIndex(group => group.some(field => data.errors?.[field]));
        if (first >= 0) { setStep(first); window.requestAnimationFrame(() => heading.current?.focus()); }
      } else {
        // Only the random request capability is retained, and only in this
        // tab; personal application details and link tokens are not stored.
        try { window.sessionStorage.setItem(ownershipProofStorageKey, requestId.current); } catch { /* The application itself was saved. */ }
        try { window.sessionStorage.removeItem("als-registration-program-interests"); } catch { /* Storage is optional. */ }
        setOwnershipRequestId(requestId.current); setSuccess(true); window.requestAnimationFrame(() => heading.current?.focus());
      }
    } catch { setFormError("We couldn’t connect. Your answers are still here; please try again."); }
    finally { inFlight.current = false; setPending(false); }
  };
  const field = (key: keyof Answers, label: string, props: { type?: string; autoComplete?: string; placeholder?: string; maxLength?: number } = {}) => <label className={styles.field} htmlFor={`registration-${key}`}><span>{label}</span><input id={`registration-${key}`} value={String(answers[key])} disabled={linkLoading || pending} onChange={event => update(key, event.target.value)} aria-invalid={!!errors[key]} aria-describedby={errors[key] ? `error-${key}` : undefined} {...props} />{errors[key] && <small id={`error-${key}`}>{errors[key]}</small>}</label>;
  if (success) return <section className={styles.panel} aria-live="polite"><CheckCircle2 className={styles.successIcon} aria-hidden="true" size={38} /><h2 ref={heading} tabIndex={-1}>Your application has been received.</h2><p>Thank you for your interest in ALS. Our admissions team will review your details and contact you about the next steps.</p><OwnershipProof requestId={ownershipRequestId} /><Link href="/" className={styles.secondary}>Return to the homepage <ArrowRight size={17} aria-hidden="true" /></Link></section>;
  const program = programs.filter(item => answers.programIds.includes(item.id)).map(item => item.name).join(", ") || "Not selected";
  return <section className={styles.panel} aria-labelledby="registration-heading">
    <OwnershipProof />
    <div className={styles.progressTop}><span>Student registration</span><span>Step {step + 1} of 4</span></div>
    <ol className={styles.progress} aria-label="Registration progress">{labels.map((label, index) => <li key={label} aria-current={step === index ? "step" : undefined} className={index <= step ? styles.active : undefined}><span>{index + 1}</span><small>{label}</small></li>)}</ol>
    <h2 id="registration-heading" ref={heading} tabIndex={-1}>{names[step]}</h2>
    <p className={styles.description}>{["We’ll use these details to contact you about your application.", "Tell us about your most recent or relevant studies.", "Choose the programs that interest you. Admissions will discuss your options before enrollment.", "Check your information before sending it to admissions."][step]}</p>
    {linkLoading && <p className={styles.hint} role="status">Checking your registration link…</p>}
    {linkMessage && <p className={styles.linkNotice} role="status">{linkMessage}</p>}
    <form onSubmit={submit} noValidate>
      {step === 0 && <div className={styles.fields}>{field("fullName", "Full name", { autoComplete: "name", maxLength: 120 })}{field("email", "Email address", { type: "email", autoComplete: "email", maxLength: 254 })}{field("phone", "Phone / WhatsApp", { type: "tel", autoComplete: "tel", placeholder: "+91 98765 43210", maxLength: 30 })}<p className={styles.hint}>Include your country code so our team can reach you.</p></div>}
      {step === 1 && <div className={styles.fields}>{field("qualification", "Qualification", { placeholder: "For example, BSc MLT", maxLength: 160 })}{field("institution", "Institution", { autoComplete: "organization", maxLength: 200 })}{field("guardian", "Guardian details (optional)", { maxLength: 250 })}{field("address", "Address (optional)", { autoComplete: "street-address", maxLength: 400 })}</div>}
      {step === 2 && <div className={styles.fields}><fieldset className={styles.programField} aria-describedby={errors.programId ? "error-programId" : undefined}><legend>Programs of interest</legend><p className={styles.programCount} aria-live="polite">{answers.programIds.length} selected · Choose one or more</p><div className={styles.programGrid}>{programs.map(item => <label key={item.id} className={styles.programCard}><input type="checkbox" checked={answers.programIds.includes(item.id)} onChange={() => toggleProgram(item.id)} /><span><strong>{item.name}</strong>{item.description && <small>{item.description}</small>}</span></label>)}</div>{errors.programId && <small id="error-programId" className={styles.error}>{errors.programId}</small>}</fieldset>{unavailable ? <p className={styles.warning} role="alert">We couldn’t load programs. Refresh the page or contact admissions for help.</p> : !programs.length && <p className={styles.warning}>There are no active programs available for registration right now.</p>}{field("preferredBatch", "Preferred batch (optional)", { placeholder: "Tell us your preferred schedule", maxLength: 200 })}<label className={styles.field} htmlFor="registration-additional"><span>Anything else? (optional)</span><textarea id="registration-additional" rows={4} maxLength={1000} value={answers.additional} onChange={event => update("additional", event.target.value)} /></label>{errors.notes && <small className={styles.error}>{errors.notes}</small>}</div>}
      {step === 3 && <><dl className={styles.review}>{[["Name", answers.fullName], ["Email", answers.email], ["Phone / WhatsApp", answers.phone], ["Qualification", answers.qualification], ["Institution", answers.institution], ["Programs of interest", program], ...(answers.preferredBatch ? [["Preferred batch", answers.preferredBatch]] : []), ...(answers.guardian ? [["Guardian", answers.guardian]] : []), ...(answers.address ? [["Address", answers.address]] : []), ...(answers.additional ? [["Additional information", answers.additional]] : [])].map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl><p className={styles.hint}>Use Back to make changes before submitting.</p><label className={styles.consent}><input type="checkbox" checked={answers.consent} onChange={event => update("consent", event.target.checked)} aria-invalid={!!errors.consent} /> <span>I consent to ALS processing my application and contacting me about admission.</span></label>{errors.consent && <small className={styles.error}>{errors.consent}</small>}</>}
      <label className={styles.honeypot} aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={website} onChange={event => setWebsite(event.target.value)} /></label>
      {formError && <p className={styles.formError} role="alert">{formError}</p>}
      {(step === 0 || step === 3) && <FormNotice registration />}
      <div className={styles.actions}>{step > 0 && <button type="button" onClick={() => move(step - 1)} disabled={pending} className={styles.secondary}><ArrowLeft size={17} aria-hidden="true" /> Back</button>}<button type="submit" className={styles.primary} disabled={pending || linkLoading || linkFailed || (step === 2 && (unavailable || !programs.length))}>{pending ? "Submitting…" : step === 3 ? "Submit application" : "Continue"} {!pending && <ArrowRight size={17} aria-hidden="true" />}</button></div>
    </form>
  </section>;
}
