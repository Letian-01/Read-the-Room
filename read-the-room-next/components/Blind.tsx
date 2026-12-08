"use client";

import { memo } from "react";
import { useThree } from "./useThree";
import { Eyebrow, Frame, Spec } from "./Sheet";
import { initBlind } from "@/lib/scenes/blind";

// Markup is static: the scene script owns this DOM after mount, so the
// component is memoised and never re-renders.
function Blind() {
  useThree("blind", initBlind);
  return (
    <>
      <header>
        <a className="back" href="#shop">All objects</a>
        <Eyebrow n="01" kind="Window blind" />
        <h1>Read Between the Blinds</h1>
        <p>Keep the nosy neighbors entertained either way.</p>
        <Spec rows={[["Matl", "VINYL"], ["Room", "BEDROOM"], ["Dim", "40\u2033 x 60\u2033"], ["No.", "RTR-BED-02"]]} />
      </header>

      <section className="stage">
        <div className="view" id="blind-view"><div className="load" id="blind-load">Loading model...</div><span className="hint">Drag to turn, scroll to zoom</span><Frame fig="01" name="Blind" /></div>
      </section>

      <section className="ctrl">
        <div className="grp"><b>Tilt</b><button data-t="80" aria-pressed="true">Side A</button><button data-t="0">Open</button><button data-t="-80">Side B</button><button id="blind-flip" aria-pressed="false">Auto flip</button></div>
        <label className="tilt"><span>B</span><input id="blind-range" type="range" min="-80" max="80" step="1" defaultValue="80" aria-label="Slat tilt" /><span>A</span></label>
      </section>
      <section className="ctrl">
        <div className="grp"><b>View</b><button data-v="front" aria-pressed="true">Front</button><button data-v="hero">Angle</button><button data-v="side">Side</button><button data-v="close">Close-up</button></div>
        <div className="grp"><b>Show</b><button id="blind-spin" aria-pressed="true">Turntable</button></div>
      </section>

      <section className="texts">
        <div className="side a"><h2>Side A: tilted up</h2><ol id="blind-ta"></ol></div>
        <div className="side"><h2>Side B: tilted down</h2><ol id="blind-tb"></ol></div>
      </section>

    </>
  );
}

export default memo(Blind);
