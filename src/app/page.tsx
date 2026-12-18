import { LegalNav } from "@/components/legal/legal-links";
import Image from "next/image";
import { ArrowRight, BookOpen, Check, ClipboardCheck, FileText, LibraryBig, Plus, Microscope, FlaskConical, Dna, Pause, Play, ArrowUp, ArrowUpRight } from "lucide-react";
import { PublicHeader } from "@/components/shared/public-header";
import { ALSLogo } from "@/components/shared/als-logo";
import { EnquiryForm } from "@/components/public/enquiry-form";
import { getPublicEnquiryPrograms } from "@/lib/enquiries-server";
import { ProgramRail } from "@/components/public/program-rail";
import { LearningPath } from "@/components/public/learning-path";
import portrait from "@/components/public/portrait-preview.module.css";
import { Laboratory } from "@/components/public/laboratory";
import { PortalShowcase } from "@/components/public/portal-showcase";
import styles from "@/components/public/home.module.css";

export const dynamic = "force-dynamic";

function programImage(name: string) {
  const normalized = name.trim().toLowerCase();
  if (normalized.startsWith("dhs")) return "/images/courses/basic-laboratory-safety.webp";
  if (normalized.startsWith("dme")) return "/images/courses/diagnostic-enzyme-markers.webp";
  if (normalized.replaceAll(" ", "").startsWith("mscmlt")) return "/images/courses/clinical-biochemistry.webp";
  if (normalized.startsWith("cre")) return "/images/courses/microbiology-essentials.webp";
  if (normalized.includes("micro")) return "/images/courses/microbiology-essentials.webp";
  if (normalized.includes("biochem")) return "/images/courses/clinical-biochemistry.webp";
  if (normalized.includes("path") || normalized.includes("hemato")) return "/images/courses/hematology-fundamentals.webp";
  return "/images/courses/medical-laboratory-technology.webp";
}

export default async function Home({ searchParams }: { searchParams: Promise<{ program?: string | string[] }> }) {
  const params = await searchParams;
  const initialProgram = typeof params.program === "string" ? params.program : "";
  let programs: Awaited<ReturnType<typeof getPublicEnquiryPrograms>> = [];
  let unavailable = false;
  try { programs = await getPublicEnquiryPrograms(); } catch { unavailable = true; }

  const preview = unavailable && process.env.VERCEL_ENV === "preview" &&
    process.env.VERCEL_GIT_COMMIT_REF === "design/als-final-polish";
  if (preview) {
    programs = ["DHS LONG TERM 2026-27", "DME Long Term", "MSc MLT Entrance", "CRE Crash Course"]
      .map((name, i) => ({ name, id: "preview-" + i }));
  }

  return <div className={styles.home}>
    <PublicHeader />
    <main id="main-content">
      <section className={styles.hero} aria-labelledby="home-title">
        <div className={`container-page ${styles.heroGrid}`}>
          <div className={styles.heroCopy}>
            <div className={styles.label}>Academy for Laboratory Science</div>
            <h1 id="home-title"><span><b>Build your</b></span>{" "}<span><b>future in</b></span>{" "}<span><em>laboratory</em></span>{" "}<span><em>science.</em></span></h1>
            <p>Learn with purpose through focused programs, subject resources, guided study and exam practice at ALS.</p>
            <div className={styles.actions}>
              <a href="#enquire" className={styles.primaryLink}>Enquire now <ArrowRight size={18} /></a>
              <a href="/register" className={styles.textLink}>Register now <ArrowUpRight size={17} /></a>
            </div>
            <div className={styles.trust}><span><Check /> Guided learning</span><span><Check /> Practice-led preparation</span></div>
          </div>
          <figure className={styles.portrait}>
            <div className={`${styles.window} ${portrait.preview}`}>
              <Image src="/images/als-editorial-student.webp" alt="Laboratory science student working with a microscope" fill sizes="(max-width: 700px) 100vw, 57vw" unoptimized preload />
            </div>
            <a className={styles.lens} href="#laboratory" aria-label="Explore the interactive microscope"><Image src="/images/courses/microbiology-essentials.webp" alt="" fill loading="eager" sizes="180px" /><Microscope size={20} /></a>
            <figcaption>A closer look at learning <span> / </span> Illustrative image</figcaption>
          </figure>
        </div>
        <div className={`container-page ${styles.admissions}`}>
          <EnquiryForm programs={programs} preview={preview} unavailable={unavailable && !preview} initialProgram={initialProgram} />
        </div>
      </section>
      <section className={styles.highlights} aria-label="Your ALS learning experience">
        <div className="container-page">
          <div><LibraryBig /><div><h2>Explore assigned courses</h2><p>Find the subjects included in your program.</p></div></div>
          <div><FileText /><div><h2>Revisit study materials</h2><p>Return to the resources shared with your batch.</p></div></div>
          <div><ClipboardCheck /><div><h2>Prepare through practice</h2><p>Work through assigned exams and review your results.</p></div></div>
        </div>
      </section>
      <section className={`container-page ${styles.block}`} id="courses" aria-labelledby="programs-title">
        <div className={styles.label}>ALS programs</div>
        <div className={styles.heading}>
          <h2 id="programs-title">Find a program <em>for your goals.</em></h2>
          <p>{preview ? "Preview only. These saved program names are shown while the admissions feed is unavailable. Enquiry submission is disabled." : "Explore the programs currently available at ALS. Ask our admissions team about course coverage, batch availability and the right starting point for you."}</p>
        </div>
        {programs.length ? <ProgramRail>
          {programs.map((program, index) => <article key={program.id} className={styles.program}>
            <div className={styles.programImage}>
              <Image src={programImage(program.name)} alt="" fill sizes="(max-width: 700px) 90vw, (max-width: 1440px) 45vw, 628px" />
              <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
            </div>
            <h3>{program.name}</h3>
            <p>{program.description || "Discuss the syllabus, available batches and learning resources with ALS admissions."}</p>
            <a href={`/?program=${encodeURIComponent(program.id)}#enquire`} aria-label={`Enquire about ${program.name}`}>Enquire about this program <ArrowUpRight /></a>
          </article>)}
        </ProgramRail> : <p className={styles.notice}>{unavailable ? "We couldn’t load the program list right now. Please refresh this page in a moment." : "Program information will appear here when admissions are available. Please check back for updates."}</p>}
        <a href="#enquire" className={styles.textLink}>Talk to admissions <ArrowRight size={18} /></a>
      </section>

      <Laboratory />
      <PortalShowcase />
      <section className={styles.journey} id="how-it-works" aria-labelledby="how-title">
        <div className={`container-page ${styles.block}`}>
          <div className={styles.label}>Learning, with purpose.</div>
          <h2 id="how-title">From your first question <em>to your first class.</em></h2>
          <LearningPath />
        </div>
      </section>
      <section className={styles.stories} id="student-stories" aria-labelledby="stories-title">
        <div className={`container-page ${styles.storyGrid}`}>
          <div>
            <div className={styles.label}>Student story</div>
            <h2 id="stories-title">The journey, in our <em>students’ words.</em></h2>
            <p>Discover the experiences and perspectives of the people learning with ALS.</p>
            <a href="#enquire" className={styles.textLink}>Start your own journey <ArrowRight size={18} /></a>
          </div>
          <article>
            <video controls preload="none" playsInline poster="/images/nayana-student-story.jpg" aria-label="Nayana’s student testimonial"><source src="/videos/nayana-student-story.mp4" type="video/mp4" />Your browser does not support video playback. <a href="/videos/nayana-student-story.mp4">Download Nayana’s video</a>.</video>
            <div><span className={styles.storyLabel}>ALS student</span><h3>Meet Nayana.</h3><p>Hear Nayana share her experience in her own words.</p></div>
          </article>
        </div>
      </section>
      <section className={styles.faq} id="faq" aria-labelledby="faq-title"><div className={`container-page ${styles.split} ${styles.block}`}><div><div className={styles.label}>Admissions FAQs</div><h2 id="faq-title">Questions <em>before you begin?</em></h2><p>Every learning journey starts somewhere. Our admissions team can help you find your next step.</p><a href="#enquire" className={styles.textLink}>Ask admissions <ArrowRight size={16} aria-hidden="true" /></a></div><div className={styles.faqList}>
        {[
          ["Who can join ALS programs?", "Eligibility can vary by program. Share your interests and background with admissions to discuss the right option for you."],
          ["How do admissions work?", "Send an enquiry and the admissions team can discuss program details, available batches and the next steps with you."],
          ["Are live classes and recordings available?", "Ask admissions about current availability for your program and batch before enrolling."],
          ["How are batches assigned?", "The ALS team will discuss available batches and enrollment details during the admissions process."],
          ["How do I access classes and materials?", "After enrollment, sign in to your student account to find your assigned courses, classes and learning resources."]
        ].map(([question, answer]) => <details key={question} ><summary>{question}<Plus size={19} aria-hidden="true" /></summary><p>{answer}</p></details>)}
      </div></div></section>
      <div className={styles.ribbon}>
        <label className={styles.motionToggle}>
          <input type="checkbox" className="sr-only" aria-label="Pause scrolling text" />
          <Pause aria-hidden="true" size={16} /><Play aria-hidden="true" size={16} />
        </label>
        <div className={styles.track} aria-hidden="true">
          {[0, 1].map(copy => (
            <div key={copy}>
              <Microscope /> Laboratory science <Dna /> Guided learning
              <FlaskConical /> Exam practice <BookOpen /> Study resources
            </div>
          ))}
        </div>
      </div>
      <section className={styles.closing} id="contact" aria-labelledby="contact-title"><Image src="/images/als-editorial-lab.webp" fill alt="Illustrative laboratory workbench" sizes="100vw" /><div className={`container-page ${styles.closingInner}`}><div><div className={styles.label}>ALS admissions</div><h2 id="contact-title">Your next chapter starts with <em>a conversation.</em></h2><p>Tell us your goals and the program you’re considering. Our admissions team can help you choose your next step.</p></div><a href="#enquire" className={styles.primaryLink}>Talk to admissions <ArrowRight size={18} aria-hidden="true" /></a></div></section>
    </main>
    <footer className={styles.footer}>
      <div className="container-page">
        <div className={styles.footerInner}>
          <div><ALSLogo /><a href="mailto:academyforlaboratoryscience@gmail.com">academyforlaboratoryscience@gmail.com</a></div>
          <nav aria-label="Footer navigation" className={styles.footerLinks}>
            <div><strong>Explore</strong><a href="#courses">Programs</a><a href="#laboratory">Laboratory viewer</a><a href="#about">Why ALS</a></div>
            <div><strong>Student life</strong><a href="#how-it-works">How it works</a><a href="#student-stories">Student stories</a><a href="#faq">FAQs</a></div>
            <div><strong>Get started</strong><a href="#enquire">Admissions enquiry</a><a href="/register">Student registration</a><a href="/login">Student &amp; staff sign in</a></div>
          </nav>
        </div>
        <LegalNav />
        <p className={styles.footerNote}>Learning resources and class access depend on your program and enrollment.<a href="#main-content">Back to top <ArrowUp size={16} aria-hidden="true" /></a></p>
      </div>
    </footer>
  </div>;
}
