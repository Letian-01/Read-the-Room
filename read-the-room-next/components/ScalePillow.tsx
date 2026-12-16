"use client";

import { memo } from "react";
import { useThree } from "./useThree";
import { Frame, Spec } from "./Sheet";
import { initScalePillow } from "@/lib/scenes/pillow";

// Markup is static: the scene script owns this DOM after mount, so the
// component is memoised and never re-renders.
function ScalePillow() {
  useThree("scales", initScalePillow);
  return (
    <>
      <header>
        <a className="back" href="#shop">All objects</a>
        <h1>Pros &amp; Cons</h1>
        <p className="kind">Pillowcase</p>
        <p>Pillowcase with all of pros and cons from the day.</p>
        <Spec rows={[["Matl", "SILK"], ["Room", "BEDROOM"], ["Dim", "20\u2033 x 30\u2033"], ["No.", "RTR-BED-01 B"]]} />
      </header>

      <section className="stage">
        <div className="view" id="scales-view"><div className="load" id="scales-load">Loading model...</div><span className="hint">Drag to turn, scroll to zoom<br />Command drag to move</span><Frame no="RTR-BED-01 B" /></div>
      </section>

      <section className="ctrl">
        <div className="grp"><b>Show</b><button data-m="pillow" aria-pressed="true">Pillowcase</button><button data-m="sleep" aria-pressed="false">Sleep on it</button></div>
        <div className="grp"><b>View</b><button data-v="hero" aria-pressed="true">Hero</button><button data-v="top">Top</button><button data-v="edge">Edge</button><button data-v="close">Close-up</button></div>
      </section>
    </>
  );
}

export default memo(ScalePillow);
