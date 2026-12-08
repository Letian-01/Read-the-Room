"use client";

import { memo } from "react";
import { useThree } from "./useThree";
import { Eyebrow, Frame, Spec } from "./Sheet";
import { initScalePillow } from "@/lib/scenes/pillow";

// Markup is static: the scene script owns this DOM after mount, so the
// component is memoised and never re-renders.
function ScalePillow() {
  useThree("scales", initScalePillow);
  return (
    <>
      <header>
        <a className="back" href="#shop">All objects</a>
        <Eyebrow n="07" kind="Pillowcase" />
        <h1>Pillowcase, Scales</h1>
        <p>Pillowcase that weighs the pros of the day against the cons. Sleep on it!</p>
        <Spec rows={[["Matl", "SILK"], ["Room", "BEDROOM"], ["Dim", "20\u2033 x 30\u2033"], ["No.", "RTR-BED-01 B"]]} />
      </header>

      <section className="stage">
        <div className="view" id="scales-view"><div className="load" id="scales-load">Loading model...</div><span className="hint">Pick Sleep on it to see it in use, drag to turn, scroll to zoom</span><Frame fig="07" name="Pillowcase B" /></div>
      </section>

      <section className="ctrl">
        <div className="grp"><b>Show</b><button data-m="pillow" aria-pressed="true">Pillowcase</button><button data-m="sleep" aria-pressed="false">Sleep on it</button></div>
        <div className="grp"><b>View</b><button data-v="hero" aria-pressed="true">Hero</button><button data-v="top">Top</button><button data-v="edge">Edge</button><button data-v="close">Close-up</button></div>
        <div className="grp"><b>Motion</b><button id="scales-spin" aria-pressed="true">Turntable</button></div>
      </section>
    </>
  );
}

export default memo(ScalePillow);
