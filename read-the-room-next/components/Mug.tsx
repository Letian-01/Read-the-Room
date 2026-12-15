"use client";

import { memo } from "react";
import { useThree } from "./useThree";
import { Eyebrow, Frame, Spec } from "./Sheet";
import { initMug } from "@/lib/scenes/mug";

// Markup is static: the scene script owns this DOM after mount, so the
// component is memoised and never re-renders.
function Mug() {
  useThree("mug", initMug);
  return (
    <>
      <header>
        <a className="back" href="#shop">All objects</a>
        <Eyebrow n="12" kind="Coffee mug" />
        <h1>Please Hold Mug</h1>
        <p>Please hold. Your call is important to us. A comfortable handle, and no flat bottom to put it down on.</p>
        <Spec rows={[["Matl", "CERAMIC"], ["Room", "KITCHEN"], ["Dim", "4″ x 5″"], ["No.", "RTR-KIT-02"]]} />
      </header>

      <section className="stage">
        <div className="view" id="mug-view"><div className="load" id="mug-load">Loading model...</div><span className="hint">Click the mug to let go of it or pick it up, drag to turn, scroll to zoom</span><Frame fig="12" name="Please Hold Mug" /></div>
      </section>

      <section className="ctrl">
        <div className="grp"><b>View</b><button data-v="hero" aria-pressed="true">Hero</button><button data-v="front">Front</button><button data-v="side">Side</button><button data-v="top">Top</button></div>
        <div className="grp"><b>Hold</b><button id="mug-hold" aria-pressed="false">Let go</button><button id="mug-music" aria-pressed="false">Hold music</button></div>
        <div className="grp"><b>Motion</b><button id="mug-spin" aria-pressed="true">Turntable</button></div>
      </section>
    </>
  );
}

export default memo(Mug);
