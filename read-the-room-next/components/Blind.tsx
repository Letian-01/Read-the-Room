"use client";

import { memo } from "react";
import { useThree } from "./useThree";
import { Frame, Spec } from "./Sheet";
import WhatsIncluded from "./WhatsIncluded";
import { initBlind } from "@/lib/scenes/blind";

// Markup is static: the scene script owns this DOM after mount, so the
// component is memoised and never re-renders.
function Blind() {
  useThree("blind", initBlind);
  return (
    <>
      <header>
        <a className="back" href="#shop">All objects</a>
        <h1>Read Between the Blinds</h1>
        <p className="kind">Window blind</p>
        <p>Keep the nosy neighbors entertained either way.</p>
        <Spec rows={[["Matl", "VINYL"], ["Room", "BEDROOM"], ["Dim", "40\u2033 x 60\u2033"], ["No.", "RTR-BED-02"]]} />
      </header>

      <section className="stage">
        <div className="view" id="blind-view"><div className="load" id="blind-load">Loading model...</div><span className="hint">Drag to turn, scroll to zoom<br />Command drag to move</span><Frame no="RTR-BED-02" /></div>
      </section>

      <section className="ctrl">
        <div className="grp"><b>Interaction</b><button data-t="80" aria-pressed="true">Side A</button><button data-t="-80">Side B</button></div>
      </section>

      <WhatsIncluded id="blind" name="Read Between the Blinds" />

    </>
  );
}

export default memo(Blind);
