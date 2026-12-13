import Image from "next/image";
import { ArrowRight, BookOpen, CalendarCheck, Check, ClipboardCheck, PlayCircle, Radio, Plus, Microscope, FlaskConical, Dna, Pause, Play, ArrowUp, ArrowUpRight } from "lucide-react";
import { PublicHeader } from "@/components/shared/public-header";
import { ALSLogo } from "@/components/shared/als-logo";
import { EnquiryForm } from "@/components/public/enquiry-form";
import { getPublicEnquiryPrograms } from "@/lib/enquiries-server";
import { ProgramRail } from "@/components/public/program-rail";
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

  const subjects = [
    ["Pathology", "hematology-fundamentals", "Blood cells", "A closer look at the shape and appearance of cells."],
    ["Microbiology", "microbiology-essentials", "Microorganisms", "Explore the microscopic world of bacteria and other organisms."],
    ["Biochemistry", "clinical-biochemistry", "Molecules", "Explore the chemistry behind biological processes."],
    ["Clinical laboratory practice", "medical-laboratory-technology", "Laboratory analysis", "Follow the connection between samples, instruments and results."],
  ];

  return <div className={styles.home}>
    <PublicHeader />
    <main id="main-content">
      <section className={styles.hero} aria-labelledby="home-title">
        <div className={`container-page ${styles.heroGrid}`}>
          <div className={styles.heroCopy}>
            <div className={styles.label}>Academy for Laboratory Science</div>
            <h1 id="home-title">Build your future in <em>laboratory science.</em></h1>
            <p>Learn with purpose through focused programs, live classes, recordings and exam practice at ALS.</p>
            <div className={styles.actions}>
              <a href="#enquire" className={styles.primaryLink}>Enquire now <ArrowRight size={18} /></a>
              <a href="#courses" className={styles.textLink}>Explore programs <ArrowUpRight size={17} /></a>
            </div>
            <div className={styles.trust}><span><Check /> Guided learning</span><span><Check /> Practice-led preparation</span></div>
          </div>
          <figure className={styles.portrait}>
            <div className={styles.window}>
              <Image src="/images/als-editorial-student.webp" alt="Laboratory science student working with a microscope" fill sizes="(max-width: 700px) 92vw, 40vw" preload />
            </div>
            <div className={styles.lens} aria-hidden="true"><Image src="/images/courses/microbiology-essentials.webp" alt="" fill sizes="130px" /></div>
            <figcaption>A closer look at learning <span> / </span> Illustrative image</figcaption>
          </figure>
          <EnquiryForm programs={programs} unavailable={unavailable} initialProgram={initialProgram} />
        </div>
      </section>
      <section className={styles.highlights} aria-label="Your ALS learning experience">
        <div className="container-page">
          <div><Radio /><div><h2>Learn in live classes</h2><p>Join the scheduled sessions available to your batch.</p></div></div>
          <div><PlayCircle /><div><h2>Revisit recorded lessons</h2><p>Return to published recordings as you study.</p></div></div>
          <div><ClipboardCheck /><div><h2>Prepare through practice</h2><p>Work through assigned exams and review your results.</p></div></div>
        </div>
      </section>
      <section className={`container-page ${styles.block}`} id="courses" aria-labelledby="programs-title">
        <div className={styles.label}>ALS programs</div>
        <div className={styles.heading}>
          <h2 id="programs-title">Find a program <em>for your goals.</em></h2>
          <p>Explore the programs currently available at ALS. Ask our admissions team about course coverage, batch availability and the right starting point for you.</p>
        </div>
        {programs.length ? <ProgramRail>
          {programs.map((program, index) => <article key={program.id} className={styles.program}>
            <div className={styles.programImage}>
              <Image src={programImage(program.name)} alt="" fill sizes="(max-width: 700px) 86vw, (max-width: 1000px) 46vw, 33vw" />
              <span aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
            </div>
            <h3>{program.name}</h3>
            <p>{program.description || "Discuss the syllabus, available batches and learning resources with ALS admissions."}</p>
            <a href={`/?program=${encodeURIComponent(program.id)}#enquire`} aria-label={`Enquire about ${program.name}`}>Enquire about this program <ArrowUpRight /></a>
          </article>)}
        </ProgramRail> : <p className={styles.notice}>{unavailable ? "We couldn’t load the program list right now. Please refresh this page in a moment." : "Program information will appear here when admissions are available. Please check back for updates."}</p>}
        <a href="#enquire" className={styles.textLink}>Talk to admissions <ArrowRight size={18} /></a>
      </section>

      <section className={styles.lab} aria-labelledby="lab-title">
        <div className={`container-page ${styles.block}`}>
          <div className={styles.label}>Inside laboratory science</div>
          <h2 id="lab-title">Curiosity is where <em>progress begins.</em></h2>
          <div className={styles.gallery}>
            {subjects.map(([subject, file, alt, description]) =>
              <figure key={file}>
                <Image src={`/images/courses/${file}.webp`} alt={alt} fill sizes="(max-width: 700px) 95vw, 55vw" />
                <figcaption><h3>{subject}</h3><p>{description}</p></figcaption>
              </figure>
            )}
          </div>
          <p className={styles.credit}>Illustrations of scientific fields. Program coverage varies. Ask admissions for syllabus details.</p>
        </div>
      </section>

      <section className={`container-page ${styles.block} ${styles.split}`} id="about" aria-labelledby="why-title">
        <div>
          <div className={styles.label}>Why choose ALS?</div>
          <h2 id="why-title">A clearer path from learning <em>to preparation.</em></h2>
          <p>Keep your laboratory science learning connected, from the subjects you study to the practice you complete.</p>
          <a href="#enquire" className={styles.textLink}>Find your way forward <ArrowRight size={18} /></a>
        </div>
        <div className={styles.path}>
          <details open><summary><BookOpen /> Learning with a subject focus <Plus /></summary><p>Follow the subjects and resources included in your program, with your assigned learning organised in one workspace.</p></details>
          <details><summary><CalendarCheck /> A batch to learn with <Plus /></summary><p>Access the classes scheduled for your enrollment and keep track of your upcoming learning sessions.</p></details>
          <details><summary><Check /> Practice you can reflect on <Plus /></summary><p>Complete published assessments, review available results and use them to guide your next study session.</p></details>
        </div>
      </section>
      <section className={styles.journey} id="how-it-works" aria-labelledby="how-title">
        <div className={`container-page ${styles.block}`}>
          <div className={styles.label}>Learning, with purpose.</div>
          <h2 id="how-title">From your first question <em>to your first class.</em></h2>
          <ol className={styles.steps}>
            <li><span>01</span><h3>Tell us your goals</h3><p>Choose a program and share any questions.</p><a href="#enquire">Start an enquiry <ArrowRight /></a></li>
            <li><span>02</span><h3>Connect with admissions</h3><p>Discuss program details and available batches with our team.</p><a href="#faq">Read the FAQs <ArrowRight /></a></li>
            <li><span>03</span><h3>Start learning</h3><p>Sign in to access your assigned classes and resources.</p><a href="/login">Student sign in <ArrowRight /></a></li>
          </ol>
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
            <div><h3>Meet Nayana.</h3><p>Hear Nayana share her experience in her own words.</p></div>
          </article>
        </div>
      </section>
      <section className={styles.faq} id="faq" aria-labelledby="faq-title"><div className={`container-page ${styles.split} ${styles.block}`}><div><div className={styles.label}>Admissions FAQs</div><h2 id="faq-title">Questions <em>before you begin?</em></h2><p>Every learning journey starts somewhere. Our admissions team can help you find your next step.</p><a href="#enquire" className={styles.textLink}>Ask admissions <ArrowRight size={16} aria-hidden="true" /></a></div><div className={styles.faqList}>
        {[
          ["Who can join ALS programs?", "Eligibility can vary by program. Share your interests and background with admissions to discuss the right option for you."],
          ["How do admissions work?", "Send an enquiry and the admissions team can discuss program details, available batches and the next steps with you."],
          ["Are live classes and recordings available?", "Students can access the live classes scheduled for their batch and published recordings available to their enrollment. Availability depends on the program."],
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
              <FlaskConical /> Exam practice <BookOpen /> Live classes
            </div>
          ))}
        </div>
      </div>
      <section className={styles.closing} id="contact" aria-labelledby="contact-title"><Image src="/images/als-editorial-lab.webp" fill alt="Illustrative laboratory workbench" sizes="100vw" /><div className={`container-page ${styles.closingInner}`}><div><div className={styles.label}>ALS admissions</div><h2 id="contact-title">Your next chapter starts with a conversation.</h2><p>Have a question about studying with ALS? Start with an enquiry.</p></div><a href="#enquire" className={styles.primaryLink}>Contact admissions <ArrowRight size={18} aria-hidden="true" /></a></div></section>
    </main>
    <footer className={styles.footer}><div className="container-page"><div className={styles.footerInner}><ALSLogo /><nav aria-label="Footer navigation" className={styles.footerLinks}><a href="#courses">Programs</a><a href="#about">Why ALS</a><a href="#how-it-works">How it works</a><a href="#student-stories">Student stories</a><a href="#faq">FAQs</a><a href="#enquire">Admissions enquiry</a><a href="/login">Student & staff sign in</a></nav></div><p className={styles.footerNote}>Academy for Laboratory Science · Learning resources and class access depend on your program and enrollment.<a href="#main-content">Back to top <ArrowUp size={16} aria-hidden="true" /></a></p></div></footer>
  </div>;
}
