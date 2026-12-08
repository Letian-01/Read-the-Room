"use client";

import { memo } from "react";
import { useThree } from "./useThree";
import { Eyebrow, Frame, Spec } from "./Sheet";
import { initCoaster } from "@/lib/scenes/coaster";

// Markup is static: the scene script owns this DOM after mount, so the
// component is memoised and never re-renders.
function Coaster() {
  useThree("coaster", initCoaster);
  return (
    <>
      <header>
        <a className="back" href="#shop">All objects</a>
        <Eyebrow n="02" kind="Bar coaster" />
        <h1>Meter Coaster</h1>
        <p>Bar coaster with a mini parking meter on the corner that holds tips. Low-poly model wrapped in painted surface textures from one 256px texture sheet in the style of a PS1 or N64 asset.</p>
        <Spec rows={[["Type", "Coaster + tip meter"], ["Texture", "256 px sheet"], ["Style", "PS1 / N64 low-poly"], ["Holds", "Tips"]]} />
      </header>

      <section className="stage">
        <div className="view" id="coaster-view"><div className="load" id="coaster-load">Loading model...</div><span className="hint">Click the meter to insert a coin, drag to turn, scroll to zoom</span><Frame fig="02" name="Coaster" /></div>
      </section>

      <section className="ctrl">
        <div className="grp"><b>View</b><button data-v="hero" aria-pressed="true">Hero</button><button data-v="front">Front</button><button data-v="top">Top</button><button data-v="meter">Meter</button></div>
        <div className="grp"><b>Show</b><button id="coaster-glass" aria-pressed="true">Martini</button><button id="coaster-spin" aria-pressed="true">Turntable</button></div>
        <div className="grp"><b>Tip</b><button id="coaster-coin">Insert coin</button></div>
      </section>

    </>
  );
}

export default memo(Coaster);
