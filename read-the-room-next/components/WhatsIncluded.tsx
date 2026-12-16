"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { initBlindBox } from "@/lib/scenes/blindbox";

// What comes in the blind's box, drawn as a parts list: the folded shipping box on a
// turntable, the product tag, the small tag (front and back) in the bedroom colours,
// and the blind itself, as the line drawing on its tag.

// the blind as drawn on its product tag: headrail, slats, tilt wand, bottom rail, 60" x 40"
function BlindLineArt() {
  const slats = Array.from({ length: 14 }, (_, i) => 66 + i * 12.5);
  return (
    <svg viewBox="0 0 320 260" role="img" aria-label="Line drawing of the window blind, 60 by 40 inches">
      <g fill="none" stroke="currentColor" strokeWidth="1.5">
        <rect x="36" y="44" width="248" height="16" rx="8" />
        <rect x="48" y="60" width="224" height="170" strokeWidth="1" />
        {slats.map((y) => <line key={y} x1="48" x2="272" y1={y} y2={y} strokeWidth="1" />)}
        <rect x="238" y="60" width="6" height="96" strokeWidth="1" />
        <rect x="236" y="156" width="10" height="7" strokeWidth="1" />
        <rect x="44" y="226" width="232" height="11" rx="5.5" />
        <g strokeWidth="1">
          <line x1="40" x2="280" y1="26" y2="26" /><line x1="36" x2="44" y1="30" y2="22" /><line x1="276" x2="284" y1="30" y2="22" />
          <line x1="20" x2="20" y1="48" y2="236" /><line x1="16" x2="24" y1="52" y2="44" /><line x1="16" x2="24" y1="240" y2="232" />
        </g>
      </g>
      <g fill="currentColor" fontSize="11" textAnchor="middle">
        <text x="160" y="20">60&Prime;</text>
        <text x="0" y="0" transform="translate(13 142) rotate(-90)">40&Prime;</text>
      </g>
    </svg>
  );
}

const ITEMS = [
  { name: "Shipping box", line: "Folded board, 41″ x 6″ x 3″" },
  { name: "Product tag", line: "RTR-BED-02" },
  { name: "Small tag", line: "Front and back" },
  { name: "Read Between the Blinds", line: "Vinyl blind, 40″ x 60″" },
];

// the tag, the small tags and the line art; drawn the same in the list and in the pop-up
function Figure({ i }: { i: number }) {
  if (i === 1) return <img src="/included/tag-RTR-BED-02.png" alt="Product tag for Read Between the Blinds, RTR-BED-02" />;
  if (i === 2) return (
    <div className="incl-pair">
      <img src="/included/bedroom-small-front.svg" alt="Small tag, front: read the room" />
      <img src="/included/bedroom-small-back.svg" alt="Small tag, back: QR code" />
    </div>
  );
  return <BlindLineArt />;
}

// the box: a turntable in the list that nothing can touch; in the pop-up it can be turned, zoomed and moved
function Box({ interactive }: { interactive: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const view = ref.current!;
    const root = interactive ? view.closest<HTMLElement>(".incl-pop")! : view.closest<HTMLElement>(".prod")!;
    return initBlindBox(view, root, interactive);
  }, [interactive]);
  return (
    <div className="incl-box" ref={ref}>
      {interactive && <span className="hint">Drag to turn, scroll to zoom<br />Command drag to move</span>}
    </div>
  );
}

const num = (i: number) => String(i + 1).padStart(2, "0");

export default function WhatsIncluded() {
  const [open, setOpen] = useState<number | null>(null);
  useEffect(() => {
    if (open === null) return;
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") setOpen(null); };
    window.addEventListener("keydown", key);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", key); document.body.style.overflow = ""; };
  }, [open]);
  return (
    <section className="incl">
      <h2>What&rsquo;s included<span>{String(ITEMS.length).padStart(2, "0")} items</span></h2>
      <ol>
        {ITEMS.map((it, i) => (
          <li key={it.name}>
            <button type="button" className="incl-open" onClick={() => setOpen(i)} aria-label={`Show ${it.name} larger`}>
              <figure>{i === 0 ? <Box interactive={false} /> : <Figure i={i} />}</figure>
              <p><b>{num(i)}</b>{it.name}<span>{it.line}</span></p>
            </button>
          </li>
        ))}
      </ol>
      {open !== null && createPortal(
        <div className="incl-pop" role="dialog" aria-modal="true" aria-label={ITEMS[open].name}>
          <div className="incl-scrim" onClick={() => setOpen(null)} />
          <div className="incl-sheet">
            <header>
              <p><b>{num(open)}</b>{ITEMS[open].name}<span>{ITEMS[open].line}</span></p>
              <button type="button" onClick={() => setOpen(null)} autoFocus>Close</button>
            </header>
            <figure className={open === 0 ? "is-box" : undefined}>{open === 0 ? <Box interactive /> : <Figure i={open} />}</figure>
          </div>
        </div>,
        document.body,
      )}
    </section>
  );
}
