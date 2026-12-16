"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { initBox } from "@/lib/scenes/blindbox";
import { INCLUDED, type Included } from "@/lib/included";

// What comes in a product's box, drawn as a parts list: the folded shipping box on a
// turntable, the product tag, the small tag (front and back) in the room's colours,
// and the product itself, as the line drawing on its tag. The data is in lib/included.ts.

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

// every other product: the drawing on its tag, lifted off the tag's ground and grid and redrawn in ink.
// The strokes are the tag's lightest (or, on a paper tag, darkest) pixels; the grid lines are fainter and drop out.
function TagLineArt({ src, crop, label }: { src: string; crop: [number, number, number, number]; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!, [x0, y0, x1, y1] = crop, w = x1 - x0, h = y1 - y0;
    const img = new Image();
    img.onload = () => {
      cv.width = w; cv.height = h;
      const c = cv.getContext("2d", { willReadFrequently: true })!;
      c.drawImage(img, x0, y0, w, h, 0, 0, w, h);
      const im = c.getImageData(0, 0, w, h), d = im.data;
      const lum = (i: number) => (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255;
      // the ground: the commonest tone along the crop's edge
      const hist = new Array(64).fill(0);
      for (let x = 0; x < w; x++) for (const y of [0, h - 1]) hist[Math.min(63, Math.floor(lum((y * w + x) * 4) * 64))]++;
      const bg = (hist.indexOf(Math.max(...hist)) + 0.5) / 64, ink = bg > 0.6 ? 0 : 1;
      const [r, g, b] = getComputedStyle(cv).color.match(/\d+/g)!.map(Number);
      for (let i = 0; i < d.length; i += 4) {
        const t = (lum(i) - bg) / (ink - bg);
        const a = Math.max(0, Math.min(1, (t - 0.42) / 0.4));
        d[i] = r; d[i + 1] = g; d[i + 2] = b; d[i + 3] = Math.round(a * 255);
      }
      c.putImageData(im, 0, 0);
    };
    img.src = src;
  }, [src, crop]);
  return <canvas ref={ref} className="incl-art" role="img" aria-label={label} />;
}

const ROOMS: Record<string, string> = { bedroom: "Bedroom", living: "Living room", entry: "Entry", kitchen: "Kitchen", object: "Objects" };

// the tag, the small tags and the line art; drawn the same in the list and in the pop-up
function Figure({ i, it, name }: { i: number; it: Included; name: string }) {
  if (i === 1) return <img src={`/included/tag-${it.tag}.png`} alt={`Product tag for ${name}, ${it.tag}`} />;
  if (i === 2) return (
    <div className="incl-pair">
      <img src={`/included/${it.room}-small-front.png`} alt={`Small tag in the ${ROOMS[it.room]} colours, front: read the room`} />
      <img src={`/included/${it.room}-small-back.png`} alt="Small tag, back: QR code" />
    </div>
  );
  return it.art
    ? <TagLineArt src={`/included/tag-${it.tag}.png`} crop={it.art} label={`Line drawing of ${name}, ${it.product}`} />
    : <BlindLineArt />;
}

// the box: a turntable in the list that nothing can touch; in the pop-up it can be turned, zoomed and moved
function Box({ interactive, it }: { interactive: boolean; it: Included }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const view = ref.current!;
    const root = interactive ? view.closest<HTMLElement>(".incl-pop")! : view.closest<HTMLElement>(".prod")!;
    return initBox(view, root, it.box, interactive);
  }, [interactive, it]);
  return (
    <div className="incl-box" ref={ref}>
      {interactive && <span className="hint">Drag to turn, scroll to zoom<br />Command drag to move</span>}
    </div>
  );
}

const num = (i: number) => String(i + 1).padStart(2, "0");

// id: the product's page id; name: its title, for the figures' descriptions
export default function WhatsIncluded({ id, name }: { id: string; name: string }) {
  const it = INCLUDED[id];
  const ITEMS = [
    { name: "Shipping box", line: it.boxLine },
    { name: "Product tag", line: it.tag },
    { name: "Small tag", line: "Front and back" },
    { name: "Product", line: it.product },
  ];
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
        {ITEMS.map((item, i) => (
          <li key={item.name}>
            <button type="button" className="incl-open" onClick={() => setOpen(i)} aria-label={`Show ${item.name} larger`}>
              <figure>{i === 0 ? <Box interactive={false} it={it} /> : <Figure i={i} it={it} name={name} />}</figure>
              <p><b>{num(i)}</b>{item.name}<span>{item.line}</span></p>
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
            <figure className={open === 0 ? "is-box" : undefined}>{open === 0 ? <Box interactive it={it} /> : <Figure i={open} it={it} name={name} />}</figure>
          </div>
        </div>,
        document.body,
      )}
    </section>
  );
}
