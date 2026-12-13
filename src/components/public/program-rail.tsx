"use client";

import { ArrowLeft, ArrowRight } from "lucide-react";
import { useEffect, useRef, useState, type ReactNode } from "react";
import styles from "./home.module.css";

export function ProgramRail({ children }: { children: ReactNode }) {
  const rail = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ start: true, end: true });

  useEffect(() => {
    const element = rail.current;
    if (!element) return;
    function measure() {
      if (!element) return;
      const range = element.scrollWidth - element.clientWidth;
      const progress = range > 0 ? element.scrollLeft / range : 0;
      element.parentElement?.style.setProperty("--rail-position", String(Math.max(0, Math.min(1, progress))));
      const start = element.scrollLeft <= 1;
      const end = element.scrollLeft + element.clientWidth >= element.scrollWidth - 1;
      setEdges(previous => previous.start === start && previous.end === end ? previous : { start, end });
    }
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    element.addEventListener("scroll", measure, { passive: true });
    const cards = new IntersectionObserver(entries => {
      for (const entry of entries) {
        entry.target.toggleAttribute("data-in-frame", entry.intersectionRatio >= 0.52);
      }
    }, { threshold: [0, 0.52] });
    for (const card of element.children) cards.observe(card);
    measure();
    return () => {
      observer.disconnect();
      cards.disconnect();
      element.removeEventListener("scroll", measure);
    };
  }, [children]);

  function move(direction: number) {
    const element = rail.current;
    if (!element) return;
    const distance = element.children[1]?.getBoundingClientRect().left - element.children[0].getBoundingClientRect().left;
    element.scrollBy({ left: direction * distance });
  }

  return <div className={styles.railWrap}>
    <div ref={rail} id="program-gallery" className={styles.rail} role="region" aria-label="Available programs" tabIndex={0}>
      {children}
    </div>
    {!(edges.start && edges.end) && <div className={styles.controls}>
      <div aria-hidden="true" className={styles.meter}><span /></div>
      <button aria-label="Previous program" aria-controls="program-gallery" disabled={edges.start} onClick={() => move(-1)}><ArrowLeft /></button>
      <button aria-label="Next program" aria-controls="program-gallery" disabled={edges.end} onClick={() => move(1)}><ArrowRight /></button>
    </div>}
  </div>;
}
