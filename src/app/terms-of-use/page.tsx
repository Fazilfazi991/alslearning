import { LegalPage, legalMetadata } from "@/components/legal/legal-page";
import { policies } from "@/components/legal/legal-links";

const page = policies[1];
export const metadata = legalMetadata(page, "ALS Academy terms for registration, batch allocation, course access, fees, study materials and responsible account use.");

export default function TermsOfUse() {
  return <LegalPage page={page} intro="These terms cover the ALS Academy website, admissions forms and learning portal. Check your written program and enrolment details for the arrangements that apply to your course." sections={[
    { id: "eligibility", title: "Registration and eligibility", body: <>
      <p>Provide accurate information, use contact details you control and tell ALS if important details change. Only apply for yourself or someone you are authorised to represent. Applicants under 18 should involve a parent or lawful guardian and check requirements with ALS before applying.</p>
      <p>An enquiry is a request for information. An application is subject to review and does not guarantee admission, reserve a seat or give you access to classes. ALS may request clarification or verification. Eligibility for an external examination or job is a separate decision made by the relevant authority.</p>
    </> },
    { id: "access", title: "Batches and access periods", body: <>
      <p>Batch allocation depends on the approved program, eligibility, available seats and schedule. A stated preference is not a confirmed allocation. Check your admission communication for your assigned batch, access dates, included subjects and any prerequisites. Ask ALS about a transfer or extension before relying on it.</p>
      <p>Access is personal and limited to your active enrolment, applicable dates and published resources. Tests may have their own windows and attempt limits. Receiving a Student Code does not guarantee permanent access. Material may become unavailable when the access period ends.</p>
    </> },
    { id: "fees", title: "Fees and enrolment decisions", body: <>
      <p>Before paying, obtain written confirmation of the fee, payment schedule, included services, access period and any cancellation, transfer and refund conditions for your program. Confirm payment instructions directly with ALS and retain your receipt. Do not send payment credentials through the admissions forms.</p>
      <p>If you need to cancel or question a charge, contact ALS with the program and transaction reference. Applicable written terms and mandatory consumer protections govern the outcome. This page does not set a universal refund rule.</p>
    </> },
    { id: "accounts", title: "Your account and conduct", body: <>
      <p>Use your own account. Do not share passwords, session details, setup links or access to lessons. Sign out after using a shared device. Report suspected compromise promptly so ALS can review access.</p>
      <p>Do not impersonate others, submit someone else’s work, distribute answers to restricted tests, harass participants, upload unlawful material, disrupt services, scrape private records or attempt to bypass access restrictions. Do not upload identifiable patient information or confidential clinical records.</p>
    </> },
    { id: "materials", title: "Study materials and recordings", body: <>
      <p>Course notes, illustrations, videos, assessments, branding and other materials belong to ALS or their respective rights holders. Use the content made available to you for personal study. Download only where permitted and respect any licence terms supplied with the material.</p>
      <p>Unless authorised or permitted by law, do not record classes, capture or redistribute restricted content, publish participant information, resell access or reuse materials commercially. Follow any class-specific recording notice. Recording availability varies by program.</p>
    </> },
    { id: "availability", title: "Availability and suspension", body: <>
      <p>Schedules, features and materials can change. Maintenance, connectivity, provider outages or security issues may interrupt service. Contact ALS promptly if an issue affects a deadline. Include the time, program and a description without sharing credentials.</p>
      <p>ALS may restrict access when enrolment ends, an account is compromised or suspected misuse needs investigation. To question a restriction, contact ALS and request a review. These terms do not remove rights that cannot lawfully be excluded.</p>
      <p>See the <a href="/privacy-policy">Privacy Policy</a> for information use and the <a href="/disclaimer">Disclaimer</a> for the limits of educational guidance. Check the date above when returning to these terms.</p>
    </> },
  ]} />;
}
