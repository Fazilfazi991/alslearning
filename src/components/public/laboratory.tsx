"use client";

import Image from "next/image";
import { Fragment, useEffect, useRef, useState, type CSSProperties } from "react";
import { Crosshair, Minus, Plus, ScanSearch } from "lucide-react";
import home from "./home.module.css";
import s from "./signature.module.css";

const plates = [
  { title: "Pathology", file: "hematology-fundamentals", alt: "Red and white blood cells", copy: "Look for the pale centres of red blood cells and the darker nuclei of white blood cells.", x: 64, y: 44 },
  { title: "Microbiology", file: "microbiology-essentials", alt: "Stylised cells and rod-shaped bacteria", copy: "Follow the outlines of the rod-shaped bacteria around the larger cell.", x: 74, y: 42 },
  { title: "Biochemistry", file: "clinical-biochemistry", alt: "Conceptual molecular models and laboratory glassware", copy: "Find the ball-and-stick models used to represent atoms and their bonds.", x: 77, y: 28 },
  { title: "Clinical laboratory practice", file: "medical-laboratory-technology", alt: "Illustrated sample tubes and laboratory analyser", copy: "Look closely at the sample tubes and the analyser behind them.", x: 32, y: 44 },
];

function Plate({ plate, index }: { plate: typeof plates[number]; index: number }) {
  const field = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(2);
  const point = useRef({ x: plate.x, y: plate.y });
  const src = "/images/courses/" + plate.file + ".webp";
  function move(x: number, y: number) {
    const limit = (n: number) => Math.min(97, Math.max(3, n));
    point.current = { x: limit(x), y: limit(y) };
    field.current?.style.setProperty("--x", point.current.x + "%");
    field.current?.style.setProperty("--y", point.current.y + "%");
  }
  function aim(clientX: number, clientY: number) {
    const rect = field.current!.getBoundingClientRect();
    move(100 * (clientX - rect.left) / rect.width, 100 * (clientY - rect.top) / rect.height);
  }
  return <figure style={{gridArea: (index + 1) + " / 1"}} className={s.plate} aria-label={plate.title}>
    <div ref={field} className={s.field}
      style={{ "--x": plate.x + "%", "--y": plate.y + "%", "--zoom": zoom } as CSSProperties}
      onPointerMove={event => {
        if (event.pointerType === "mouse") aim(event.clientX, event.clientY);
      }}>
      <Image src={src} alt={plate.alt} fill unoptimized />
      <button type="button" className={s.aim} aria-label={"Move lens on " + plate.title} aria-describedby="lens-help"
        onClick={event => {
          if (event.detail) aim(event.clientX, event.clientY);
          else move(plate.x, plate.y);
        }}
        onKeyDown={event => {
          const directions: Record<string, number[]> = { ArrowLeft: [-6, 0], ArrowRight: [6, 0], ArrowUp: [0, -6], ArrowDown: [0, 6] };
          const delta = directions[event.key];
          if (!delta) return;
          event.preventDefault();
          move(point.current.x + delta[0], point.current.y + delta[1]);
        }}>
        <span className={s.magnified}><Image src={src} alt="" fill unoptimized /></span>
        <span className={s.reticle} aria-hidden="true"><Crosshair size={20} /></span>
      </button>
    </div>
    <figcaption>
      <div className={s.tools}>
        <span>0{index + 1} / 04</span>
        <button type="button" aria-label={"Zoom out on " + plate.title} disabled={zoom <= 1} onClick={() => setZoom(zoom - 0.5)}><Minus /></button>
        <output aria-label="Image zoom">{zoom}×</output>
        <button type="button" aria-label={"Zoom in on " + plate.title} disabled={zoom >= 3} onClick={() => setZoom(zoom + 0.5)}><Plus /></button>
        <button type="button" aria-label={"Reset " + plate.title + " lens"} onClick={() => { move(plate.x, plate.y); setZoom(2); }}><ScanSearch /></button>
      </div>
      <h3>{plate.title}</h3><p>{plate.copy}</p>
    </figcaption>
  </figure>;
}

export function Laboratory() {
  const gallery = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);
  useEffect(() => {
    const node = gallery.current!;
    let frame = 0;
    function measure() {
      frame = 0;
      const bounds = node.getBoundingClientRect();
      const middle = window.innerHeight * 0.52;
      if (bounds.bottom < 0 || bounds.top > window.innerHeight) return;
      let current = 0;
      Array.from(node.querySelectorAll("figure")).forEach((plate, index) => {
        if (plate.getBoundingClientRect().top <= middle) current = index;
      });
      setActive(current);
      const progress = Math.min(1, Math.max(0, (middle - bounds.top) / Math.max(1, bounds.height - middle + 140)));
      node.parentElement?.style.setProperty("--read", String(progress));
    }
    function schedule() {
      if (!frame) frame = requestAnimationFrame(measure);
    }
    measure();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);
  return <section className={home.lab} id="laboratory" aria-labelledby="lab-title">
    <div className={`container-page ${home.block}`}>
      <div className={s.index}>
        <div className={home.label}>Inside laboratory science</div>
        <h2 id="lab-title">Curiosity is where <em>progress begins.</em></h2>
        <p id="lens-help">Move the lens with your pointer, tap the image or use the arrow keys. Zoom changes the illustration, not the scientific scale.</p>
        <nav aria-label="Explore laboratory illustrations">
          {plates.map(({ title }, i) => <a key={title} href={"#plate-" + i} aria-current={i === active ? "step" : undefined}><span>0{i + 1}</span>{title}</a>)}
        </nav>
        <small>Illustrations only. Ask admissions about program coverage.</small>
      </div>
      <div className={s.plates} ref={gallery}>
        {plates.map((plate, index) => <Fragment key={plate.file}>
          <span aria-hidden="true" id={"plate-" + index} className={s.anchor} style={{gridArea: (index + 1) + " / 1"}} />
          <Plate plate={plate} index={index} />
        </Fragment>)}
      </div>
    </div>
  </section>;
}
