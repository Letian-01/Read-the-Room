"use client";

import { memo } from "react";
import { useThree } from "./useThree";
import { Frame, Spec } from "./Sheet";
import { initMug } from "@/lib/scenes/mug";

// Markup is static: the scene script owns this DOM after mount, so the
// component is memoised and never re-renders.
function Mug() {
  useThree("mug", initMug);
  return (
    <>
      <header>
        <a className="back" href="#shop">All objects</a>
        <h1>Please Hold</h1>
        <p className="kind">Coffee mug</p>
        <p>Please hold. Your call is important to us. A comfortable handle, and no flat bottom to put it down on.</p>
        <Spec rows={[["Matl", "CERAMIC"], ["Room", "KITCHEN"], ["Dim", "4″ x 5″"], ["No.", "RTR-KIT-02"]]} />
      </header>

      <section className="stage">
        <div className="view" id="mug-view"><div className="load" id="mug-load">Loading model...</div><span className="hint">Drag to turn, scroll to zoom<br />Command drag to move</span><Frame no="RTR-KIT-02" /></div>
      </section>

      <section className="ctrl">
        <div className="grp"><b>View</b><button data-v="hero" aria-pressed="true">Hero</button><button data-v="front">Front</button><button data-v="side">Side</button><button data-v="top">Top</button></div>
        <div className="grp"><b>Hold</b><button id="mug-hold" aria-pressed="false">Let go</button><button id="mug-music" aria-pressed="false">Hold music</button></div>
      </section>
    </>
  );
}

export default memo(Mug);
