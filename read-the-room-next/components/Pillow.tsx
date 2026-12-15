"use client";

import { memo } from "react";
import { useThree } from "./useThree";
import { Eyebrow, Frame, Spec } from "./Sheet";
import { initPillow } from "@/lib/scenes/pillow";

// Markup is static: the scene script owns this DOM after mount, so the
// component is memoised and never re-renders.
function Pillow() {
  useThree("pillow", initPillow);
  return (
    <>
      <header>
        <a className="back" href="#shop">All objects</a>
        <Eyebrow n="06" kind="Pillowcase" />
        <h1>Sleep on it</h1>
        <p>Pillowcase with all of your most valuable thoughts. Sleep on it!</p>
        <Spec rows={[["Matl", "SILK"], ["Room", "BEDROOM"], ["Dim", "20\u2033 x 30\u2033"], ["No.", "RTR-BED-01"]]} />
      </header>

      <section className="stage">
        <div className="view" id="pillow-view"><div className="load" id="pillow-load">Loading model...</div><span className="hint">Pick Sleep on it to see it in use, drag to turn, scroll to zoom</span><Frame fig="06" name="Sleep on it" /></div>
      </section>

      <section className="ctrl">
        <div className="grp"><b>Show</b><button data-m="pillow" aria-pressed="true">Pillowcase</button><button data-m="sleep" aria-pressed="false">Sleep on it</button></div>
        <div className="grp"><b>View</b><button data-v="hero" aria-pressed="true">Hero</button><button data-v="top">Top</button><button data-v="edge">Edge</button><button data-v="close">Close-up</button></div>
        <div className="grp"><b>Motion</b><button id="pillow-spin" aria-pressed="true">Turntable</button></div>
      </section>
    </>
  );
}

export default memo(Pillow);
