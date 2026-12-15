"use client";

// The loading screen: covers the page from its first paint until the site has settled after a reload (the models
// building and compiling their materials, which holds the page up for a moment). Paper ground on the square grid,
// with only the footer's R in the middle: its door swings open on the stem and each time it opens the R turns to its
// other colours (blue / grey), as in the footer. It fades out once every model has loaded and the frames run smooth.

import { useEffect, useRef, useState } from "react";
import { R_OUTER, R_PANEL, R_GRID } from "./Footer";
import "./loader.css";

const MIN_MS = 900; // shown at least this long, so it never just flickers
const MAX_MS = 10000; // and never longer than this, whatever happens
const SMOOTH_FRAMES = 10; // this many frames in a row with no stall means the page has settled
const QUICK_MS = 100; // a frame longer than this is a stall (a model building, a material compiling)

export default function Loader() {
  const [state, setState] = useState<"on" | "out" | "gone">("on");
  const t0 = useRef(0);

  useEffect(() => {
    t0.current = performance.now();
    const html = document.documentElement;
    html.style.overflow = "hidden";
    let raf = 0;
    let last = performance.now();
    let quick = 0;
    const loaded = () =>
      document.readyState === "complete" && !document.querySelector('.view > .load[id$="-load"]');
    const tick = (now: number) => {
      const dt = now - last;
      last = now;
      quick = dt < QUICK_MS ? quick + 1 : 0;
      const age = now - t0.current;
      if ((age > MIN_MS && loaded() && quick >= SMOOTH_FRAMES) || age > MAX_MS) {
        setState("out");
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const cap = setTimeout(() => setState("out"), MAX_MS); // also when frames aren't running (a background tab)
    return () => {
      cancelAnimationFrame(raf);
      clearTimeout(cap);
    };
  }, []);

  useEffect(() => {
    if (state !== "out") return;
    document.documentElement.style.overflow = "";
    const t = setTimeout(() => setState("gone"), 600);
    return () => clearTimeout(t);
  }, [state]);

  if (state === "gone") return null;
  // The footer's logo box, exactly (same viewBox, same size, same door box and perspective), with only the R drawn in
  // it. The R and the door are each drawn twice, in blue and in grey, and the colour change is the grey copy fading in
  // and out: with the door's swing that keeps the whole animation on opacity and transform, which the browser runs off
  // the main thread, so it keeps moving while the models are being built.
  const tones = ["blue", "grey"] as const;
  return (
    <div className={`ld${state === "out" ? " ld-out" : ""}`} role="status" aria-label="Loading">
      <div className="ld-logo">
        {tones.map((t) => (
          <svg key={t} className={`ld-r ld-${t}`} viewBox="406.87 220.79 3696.34 1569.08" aria-hidden="true">
            <path d={R_OUTER} className="ld-frame" />
            <path d={R_PANEL} className="ld-doorway" />
          </svg>
        ))}
        <div className="ld-doorbox" aria-hidden="true">
          <div className="ld-door">
            {tones.map((t) => (
              <svg key={t} className={`ld-${t}`} viewBox="707.16 521.35 586.18 1256.55">
                <path d={R_PANEL} className="ld-panel" />
                <path d={R_GRID} className="ld-grid" />
              </svg>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
