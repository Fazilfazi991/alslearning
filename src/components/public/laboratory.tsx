"use client";

import Image from "next/image";
import { useRef, useState, type CSSProperties } from "react";
import { ChevronLeft, ChevronRight, Crosshair, Minus, Plus, ScanSearch } from "lucide-react";
import home from "./home.module.css";
import s from "./signature.module.css";

const plates = [
  { title: "Pathology", file: "hematology-fundamentals", alt: "Red and white blood cells", copy: "Look for the pale centres of red blood cells and the darker nuclei of white blood cells.", x: 64, y: 44 },
  { title: "Microbiology", file: "microbiology-essentials", alt: "Stylised cells and rod-shaped bacteria", copy: "Follow the outlines of the rod-shaped bacteria around the larger cell.", x: 74, y: 42 },
  { title: "Biochemistry", file: "clinical-biochemistry", alt: "Conceptual molecular models and laboratory glassware", copy: "Find the ball-and-stick models used to represent atoms and their bonds.", x: 77, y: 28 },
  { title: "Clinical laboratory practice", file: "medical-laboratory-technology", alt: "Illustrated sample tubes and laboratory analyser", copy: "Look closely at the sample tubes and the analyser behind them.", x: 32, y: 44 },
];

export function Laboratory() {
  const [index, setIndex] = useState(0);
  const plate = plates[index];
  const field = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(2);
  const point = useRef({ x: plate.x, y: plate.y });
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

  function select(next: number) {
    const position = (next + plates.length) % plates.length;
    setIndex(position);
    move(plates[position].x, plates[position].y);
  }

  function images(magnified: boolean) {
    return plates.map((item, i) => (
      <Image key={item.file} src={`/images/courses/${item.file}.webp`} fill unoptimized
        alt={magnified || i !== index ? "" : item.alt}
        className={i === index ? s.selected : undefined} />
    ));
  }

  return <section className={home.lab} id="laboratory" aria-labelledby="lab-title">
    <div className={`container-page ${home.block}`}>
      <div className={s.index}>
        <div className={home.label}>Inside laboratory science</div>
        <h2 id="lab-title">Curiosity is where <em>progress begins.</em></h2>
        <p id="lens-help">Choose a field, then move the lens with your pointer, tap the illustration or use the arrow keys.</p>
        <div className={s.disciplines} role="group" aria-label="Choose a discipline">
          {plates.map((item, i) => <button type="button" key={item.file}
            aria-pressed={index === i} aria-controls="lab-viewer" onClick={() => select(i)}>
            <span>0{i + 1}</span>{item.title}
          </button>)}
        </div>
        <small>Illustrations only. Zoom changes image size, not scientific scale. Ask admissions about program coverage.</small>
      </div>
      <figure id="lab-viewer" className={s.plate} aria-label={plate.title}>
        <div ref={field} className={s.field}
          style={{ "--x": plate.x + "%", "--y": plate.y + "%", "--zoom": zoom } as CSSProperties}
          onPointerMove={event => {
            if (event.pointerType === "mouse") aim(event.clientX, event.clientY);
          }}>
          {images(false)}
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
            <span className={s.magnified}>{images(true)}</span>
            <span key={plate.file} className={s.reticle} aria-hidden="true"><Crosshair size={20} /></span>
          </button>
        </div>
        <figcaption>
          <div className={s.gauge} aria-hidden="true"><span style={{ transform: "scaleX(" + (index + 1) / plates.length + ")" }} /></div>
          <div className={s.tools}>
            <span className={s.position}>0{index + 1} / 04</span>
            <button type="button" aria-label={"Zoom out on " + plate.title} disabled={zoom <= 1} onClick={() => setZoom(zoom - 0.5)}><Minus /></button>
            <output aria-label="Image zoom">{zoom}×</output>
            <button type="button" aria-label={"Zoom in on " + plate.title} disabled={zoom >= 3} onClick={() => setZoom(zoom + 0.5)}><Plus /></button>
            <button type="button" aria-label={"Reset " + plate.title + " lens"} onClick={() => { move(plate.x, plate.y); setZoom(2); }}><ScanSearch /></button>
          </div>
          <div className={s.readout}>
            <div aria-live="polite" aria-atomic="true"><h3 key={plate.title}>{plate.title}</h3><p key={plate.file}>{plate.copy}</p></div>
            <div className={s.browse}>
              <button type="button" aria-label="Previous discipline" onClick={() => select(index - 1)}><ChevronLeft /></button>
              <button type="button" aria-label="Next discipline" onClick={() => select(index + 1)}><ChevronRight /></button>
            </div>
          </div>
        </figcaption>
      </figure>
    </div>
  </section>;
}
