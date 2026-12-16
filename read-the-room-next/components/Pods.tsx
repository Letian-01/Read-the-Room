"use client";

import { memo } from "react";
import { useThree } from "./useThree";
import { Frame, Spec } from "./Sheet";
import { initPods } from "@/lib/scenes/pods";

// Markup is static: the scene script owns this DOM after mount, so the
// component is memoised and never re-renders.
function Pods() {
  useThree("pods", initPods);
  return (
    <>
      <header>
        <a className="back" href="#shop">All objects</a>
        <h1>Decor Pods</h1>
        <p className="kind">Earphones</p>
        <p>Not for listening, just decoration. A pocket case with the earphones inside, on a cable that plugs into nothing.</p>
        <Spec rows={[["Matl", "CABLE"], ["Room", "OBJECTS"], ["Dim", "2″ x 2″"], ["No.", "RTR-OBJ-01"]]} />
      </header>

      <section className="stage">
        <div className="view" id="pods-view"><div className="load" id="pods-load">Loading model...</div><span className="hint">Drag to turn, scroll to zoom<br />Command drag to move</span><Frame no="RTR-OBJ-01" /></div>
      </section>

      <section className="ctrl">
        <div className="grp"><b>View</b><button data-v="hero" aria-pressed="true">Hero</button><button data-v="front">Front</button><button data-v="top">Top</button></div>
        <div className="grp"><b>Case</b><button id="pods-open" aria-pressed="false">Open</button><button id="pods-out" aria-pressed="false">Take out</button></div>
      </section>
    </>
  );
}

export default memo(Pods);
