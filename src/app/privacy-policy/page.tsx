import { LegalPage, legalMetadata } from "@/components/legal/legal-page";
import { policies } from "@/components/legal/legal-links";

const page = policies[0];
export const metadata = legalMetadata(page, "How ALS Academy handles admissions, accounts and study records, your privacy choices and how to raise a grievance.");

export default function PrivacyPolicy() {
  return <LegalPage page={page} intro="This policy explains how ALS Academy handles personal information when you visit alsacademy.net, ask about a program, apply for admission or use the student portal." sections={[
    { id: "admissions", title: "Enquiries and applications", body: <>
      <p>We use the information you provide to answer questions, assess applications, check eligibility and batch availability, and contact you about admission.</p>
      <ul>
        <li><strong>Enquiries.</strong> We ask for your name, phone or WhatsApp number and program of interest. You can add an email address and a message. Admissions staff may keep follow-up notes, contact outcomes and a history of changes.</li>
        <li><strong>Registration.</strong> We ask for your name, email, phone, qualification, institution and chosen program. You may provide a preferred batch, guardian details, address and other notes. Only give another person’s details if you have permission.</li>
        <li><strong>Private registration links.</strong> A link from ALS can prefill contact and program details from an earlier enquiry. Keep the link private. We may connect the application to that enquiry and check for duplicate requests or existing accounts.</li>
      </ul>
      <p>We may reply by phone, WhatsApp or email using the details provided. Asking about a program or applying does not subscribe you to promotional messages. If you leave out required information, we may be unable to process your request.</p>
    </> },
    { id: "learning", title: "Accounts and learning activity", body: <>
      <p>If admitted, your student record may include a permanent Student Code, contact details, an optional profile photo, admission date, course and batch history, access dates and account status. Staff use these records to manage enrolment, support requests and access to assigned materials.</p>
      <p>Our authentication service processes your sign-in details, account identifiers, verification and session information. If you already have an account, we may ask you to sign in to verify ownership before linking a new enrolment.</p>
      <p>Depending on the features available to you, we may process lesson activity, viewing position and completion, test answers, attempts, scores, feedback and certificates. We use these to show progress, assess work and support teaching. If you join an enabled online session, participation and connection data and any audio or video you choose to transmit may also be processed. Check the session notice for recording arrangements.</p>
      <p>The public student workspace demonstration uses sample data. The choices you make there do not update a student record.</p>
    </> },
    { id: "cookies", title: "Cookies, storage and security", body: <>
      <p>Session cookies help keep you signed in. When you use admissions forms, the site may issue signed browser cookies for up to 30 days to limit abuse. This cookie lifetime does not determine how long we keep an application. A registration request identifier may be held in session storage for that tab to help verify an existing account.</p>
      <p>We and our providers may process IP addresses, browser information, request times and error logs to deliver and protect the site. We use request identifiers and hashed values derived from contact details and a browser identifier or trusted network address to detect duplicates and excessive submissions.</p>
      <p>You can block or clear cookies and site storage in your browser. Doing so may sign you out or interrupt an application. We use access controls, permission checks and secure connections to protect information. No online system is risk-free. Sign out on shared devices and report unexpected access promptly.</p>
    </> },
    { id: "sharing", title: "Who handles your information", body: <>
      <p>Admissions staff, administrators and teachers may use information relevant to their roles. We use Vercel for website hosting and request handling, and Supabase for the database, account authentication and file storage. When enabled, Cloudflare services may support online classes or media delivery.</p>
      <p>Email and messaging providers, including Google and WhatsApp where used, process communications sent through their services. Providers may process data outside India, subject to applicable transfer restrictions. We may also disclose information when required by law or to address fraud, security incidents or legal claims.</p>
    </> },
    { id: "retention", title: "How long records are kept", body: <>
      <p>Retention depends on the purpose of each record. Enquiries and unsuccessful applications may be needed for follow-up, review or disputes. Student, assessment and enrolment records may be needed after access ends to verify study history or meet legal obligations. Security logs, backups and audit records may follow separate schedules.</p>
      <p>We do not specify a single retention period for all information. Ask us about a particular record or request deletion when it is no longer needed. Legal requirements or unresolved claims may prevent immediate deletion.</p>
    </> },
    { id: "children", title: "Applicants under 18", body: <>
      <p>If you are under 18, involve a parent or lawful guardian and contact ALS before sending personal details. A guardian should check eligibility and ask about any required verification and consent. Entering a guardian’s name alone does not verify parental consent.</p>
      <p>A parent or guardian who believes a child supplied information without the necessary permission can contact ALS to request review, correction or removal.</p>
    </> },
    { id: "choices", title: "Your choices and privacy requests", body: <>
      <p>You can ask what information we hold, how we use or share it, and request access, correction, completion, updating or erasure. You may also raise a grievance or ask about nomination of another individual to exercise rights where the law provides for it. Rights and exceptions depend on the law in force.</p>
      <p>To withdraw consent, email <a href="mailto:academyforlaboratoryscience@gmail.com?subject=Withdraw%20consent">ALS Academy</a> with the activity you want stopped, or tell the admissions team when they contact you. Withdrawal concerns future use based on that consent. It does not invalidate earlier lawful processing or prevent use independently required or permitted by law. We may be unable to continue a service that needs the information.</p>
      <p>For complaints, start with the <a href="#contact">grievance channel below</a>. Where the applicable provisions permit, you can approach the Data Protection Board of India after using the available internal grievance process.</p>
    </> },
    { id: "india", title: "Indian privacy law and timing", body: <>
      <p>India’s Digital Personal Data Protection Act, 2023 and Rules, 2025 take effect in stages. The notifications dated 13 November 2025 brought the initial provisions into force on publication. The Consent Manager provisions follow after one year. The principal processing duties, children’s safeguards and individual rights are scheduled for the 18-month stage in May 2027.</p>
      <p>Until then, existing protections, including the Information Technology Act, 2000 and the 2011 sensitive personal data rules, apply where relevant. You can send a privacy request now. We will update this page as practices or legal requirements change.</p>
      <p>Official texts include the <a href="https://www.indiacode.nic.in/bitstream/123456789/22037/1/a2023-22.pdf">DPDP Act</a>, the <a href="https://www.meity.gov.in/static/uploads/2025/11/c56ceae6c383460ca69577428d36828b.pdf">commencement notification</a> and the <a href="https://www.meity.gov.in/static/uploads/2025/11/53450e6e5dc0bfa85ebd78686cadad39.pdf">DPDP Rules</a>.</p>
    </> },
  ]} />;
}
