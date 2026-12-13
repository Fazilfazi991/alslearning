"use client";

import { useState } from "react";
import { ArrowRight, GraduationCap, MessagesSquare, Target } from "lucide-react";
import styles from "./home.module.css";

const stages = [
  { icon: Target, title: "Tell us your goals", copy: "Choose a program and share any questions.", href: "#enquire", action: "Start an enquiry" },
  { icon: MessagesSquare, title: "Connect with admissions", copy: "Discuss program details and available batches with our team.", href: "#faq", action: "Read the FAQs" },
  { icon: GraduationCap, title: "Start learning", copy: "Sign in to access your assigned classes and resources.", href: "/login", action: "Student sign in" },
];

export function LearningPath() {
  const [active, setActive] = useState(0);
  const stage = stages[active];
  return <div className={styles.pathway}>
    <div className={styles.route} role="group" aria-label="Explore admissions steps">
      <svg viewBox="0 0 1000 100" preserveAspectRatio="none" aria-hidden="true">
        <path pathLength="100" d="M0 50 C180 190 310 -90 500 50 S820 -90 1000 50" />
        <path pathLength="100" strokeDasharray="100" strokeDashoffset={100 - active * 50}
          d="M0 50 C180 190 310 -90 500 50 S820 -90 1000 50" />
      </svg>
      {stages.map(({ icon: Icon, title }, i) =>
        <button type="button" key={title} onClick={() => setActive(i)}
          aria-pressed={active === i} aria-controls="stage-detail">
          <span><Icon aria-hidden="true" /></span>
          {title}
        </button>
      )}
    </div>
    <div id="stage-detail" aria-live="polite" aria-atomic="true" className={styles.detail}>
      <div key={stage.title}>
        <span>Step {active + 1} of 3<progress aria-label="Admissions step" value={active + 1} max={3} /></span>
        <p>{stage.copy}</p>
        <a className={styles.primaryLink} href={stage.href}>{stage.action} <ArrowRight size={18} /></a>
      </div>
    </div>
  </div>;
}
