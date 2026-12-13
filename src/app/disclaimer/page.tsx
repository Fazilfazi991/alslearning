import { LegalPage, legalMetadata } from "@/components/legal/legal-page";
import { policies } from "@/components/legal/legal-links";

const page = policies[2];
export const metadata = legalMetadata(page, "The scope of ALS Academy’s laboratory science education, examination preparation, demonstrations and external references.");

export default function Disclaimer() {
  return <LegalPage page={page} intro="ALS Academy provides laboratory science education and examination preparation. Use these materials to support your studies and check official requirements before making decisions." sections={[
    { id: "outcomes", title: "Examinations and employment", body: <>
      <p>Enrolment, attendance, practice results and course completion do not guarantee examination success, a rank, selection, recruitment, placement, employment or a salary. Outcomes depend on individual preparation and decisions made by examining bodies, institutions and employers.</p>
      <p>Student stories describe individual experiences. They do not predict your outcome or establish a success rate. Practice scores and progress indicators are learning aids, not official results.</p>
    </> },
    { id: "authorities", title: "Exam authorities and recognition", body: <>
      <p>References to examinations, institutions, recruitment boards or public agencies identify the subject of preparation. They do not establish that ALS represents those bodies, conducts their examinations or has their approval, endorsement, affiliation or accreditation.</p>
      <p>Confirm eligibility, syllabus, application procedures, opening dates, fees, vacancies and results directly with the relevant authority. Applying to ALS does not register you for an external examination or recruitment process.</p>
      <p>Do not treat an ALS course or completion record as a professional licence, government recognition or a substitute for a required qualification. Ask the receiving institution or regulator what it accepts.</p>
    </> },
    { id: "health", title: "Education and medical decisions", body: <>
      <p>Lessons, quizzes and illustrations are for education. They are not individual medical advice, a diagnosis, treatment instructions or authorisation to perform clinical work. Consult a qualified healthcare professional for medical questions.</p>
      <p>Clinical practice requires appropriate supervision, approved procedures and local safety requirements. Do not rely on a teaching illustration or sample answer to interpret a patient’s results.</p>
    </> },
    { id: "examples", title: "Illustrations and demonstrations", body: <>
      <p>Laboratory scenes, the interactive lens and scientific graphics are illustrative. Image zoom is not calibrated microscope magnification. Images do not establish that ALS owns a depicted facility or equipment.</p>
      <p>The public portal walkthrough uses sample lessons, questions and progress data. It is not an enrolled student’s account or a promise that every feature, live session or recording is included. Check your program details with admissions.</p>
    </> },
    { id: "updates", title: "Updates and external links", body: <>
      <p>Content may contain errors or become outdated. External websites are controlled by their operators and may change independently. Check primary sources for time-sensitive information and report a suspected error with the page or lesson title and relevant source.</p>
      <p>Read the <a href="/terms-of-use">Terms of Use</a> for course access conditions. Nothing here limits rights or remedies protected by applicable law.</p>
    </> },
  ]} />;
}
