"use client";

import { useState } from "react";
import Image from "next/image";
import { ArrowRight, BookOpen, Check, ChevronRight, FileText, FileCheck2, TrendingUp } from "lucide-react";
import home from "./home.module.css";
import s from "./signature.module.css";

const features = [
  { name: "My Courses", title: "Learning with a subject focus", icon: BookOpen, copy: "Follow the subjects and resources included in your assigned program. Choose a lesson to see a sample study note." },
  { name: "Exams & Quizzes", title: "Practice you can reflect on", icon: FileCheck2, copy: "Work through assigned questions and review available results. Try a sample question in the student workspace." },
  { name: "Progress", title: "Plan your next study session", icon: TrendingUp, copy: "See your program progress and return to learning in progress. The figures here are examples, not student results." },
];
const lessons = [
  ["Blood cells", "Red blood cells carry oxygen with the help of haemoglobin."],
  ["Cell structure", "Mature human red blood cells have no nucleus. White blood cells have nuclei."],
  ["Plasma", "Plasma is the liquid part of blood. It carries proteins, nutrients and other substances."],
];

export function PortalShowcase() {
  const [active, select] = useState(0);
  const [lesson, open] = useState(0);
  const [answer, choose] = useState("");
  const feature = features[active];
  return <section className={`container-page ${home.block} ${s.showcase}`} id="about" aria-labelledby="why-title">
    <div className={home.label}>Why choose ALS?</div>
    <div className={home.heading}>
      <h2 id="why-title">A clearer path from learning <em>to preparation.</em></h2>
      <p>Keep your laboratory science learning connected, from the subjects you study to the practice you complete.</p>
    </div>
    <div className={s.workspace}>
      <div className={s.editorial}>
        <div className={home.label}>A batch to learn with</div>
        <p>Follow the learning assigned to your batch in one student workspace.</p>
        <div key={active} className={s.explanation}>
          <span>0{active + 1} / 03</span>
          <h3>{feature.title}</h3>
          <p>{feature.copy}</p>
        </div>
        <a className={home.textLink} href="#enquire">Find your way forward <ArrowRight size={18} /></a>
      </div>
      <div className={s.device} role="region" aria-label="Interactive student portal demo">
        <div className={s.bar}>
          <Image src="/brand/als-logo-official.png" width={34} height={33} style={{ height: "auto" }} alt="" />
          Student Portal <span>Sample data</span>
        </div>
        <div className={s.tabs} role="group" aria-label="Explore the sample portal">
          {features.map(({ name, icon: Icon }, i) =>
            <button type="button" key={name} aria-pressed={i === active} aria-controls="portal-content" onClick={() => select(i)}><Icon size={18} />{name}</button>
          )}
        </div>
        <div id="portal-content" className={s.content} key={active} aria-label={feature.name} role="region">
          {active === 0 ? <>
            <div className={s.banner}>
              <Image src="/images/courses/hematology-fundamentals.webp" fill sizes="(max-width: 700px) 92vw, 50vw" alt="" />
              <div>Assigned course<h3>Haematology</h3></div>
            </div>
            <div className={s.lessons}>
              <div>{lessons.map(([name], i) => <button type="button" key={name} aria-pressed={lesson === i} onClick={() => open(i)}>{name}<ChevronRight size={16} /></button>)}</div>
              <div className={s.note} key={lesson} aria-live="polite"><FileText size={20} /> Study note<p>{lessons[lesson][1]}</p></div>
            </div>
          </> : active === 1 ? <>
            <strong>Practice question · Haematology</strong>
            <h3>Which cells carry oxygen using haemoglobin?</h3>
            {["White blood cells", "Red blood cells", "Platelets"].map(option =>
              <button type="button" className={s.answer} key={option} onClick={() => choose(option)} aria-pressed={answer === option}>{option}{answer === option && <Check size={16} />}</button>
            )}
            <p role="status">{answer && (answer === "Red blood cells" ? "Correct. Haemoglobin binds oxygen in red blood cells." : "Try again. Open My Courses to review the blood cells note.")}</p>
          </> : <>
            <strong>Program progress · Example</strong>
            <h3>Haematology</h3>
            <p>2 of 3 lessons completed</p>
            <div className={s.progress} aria-hidden="true"><span /></div>
            {lessons.map(([name], i) => <div className={s.row} key={name}>{name}<span>{i < 2 ? "Completed" : "In progress"}</span></div>)}
            <button type="button" className={home.textLink} onClick={() => { open(2); select(0); }}>Continue with Plasma <ArrowRight size={16} /></button>
          </>}
        </div>
      </div>
    </div>
  </section>;
}
