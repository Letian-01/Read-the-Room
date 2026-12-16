"use client";

import { memo } from "react";
import { useThree } from "./useThree";
import { Frame, Spec } from "./Sheet";
import WhatsIncluded from "./WhatsIncluded";
import { initCoaster } from "@/lib/scenes/coaster";

// Markup is static: the scene script owns this DOM after mount, so the
// component is memoised and never re-renders.
function Coaster() {
  useThree("coaster", initCoaster);
  return (
    <>
      <header>
        <a className="back" href="#shop">All objects</a>
        <h1>Meter Coaster</h1>
        <p className="kind">Bar coaster</p>
        <p>
          A mini parking spot for the all the martinis in the world.
          <br />
          <br />
          *Comes with martini glass.
        </p>
        <Spec rows={[["Matl", "VINYL, GLASS"], ["Room", "LIVING"], ["Dim", "4\u2033 x 4\u2033 x 3.75\u2033"], ["No.", "RTR-LIV-02"]]} />
      </header>

      <section className="stage">
        <div className="view" id="coaster-view"><div className="load" id="coaster-load">Loading model...</div><span className="hint">Drag to turn, scroll to zoom<br />Command drag to move</span><Frame no="RTR-LIV-02" /></div>
      </section>

      <section className="ctrl">
        <div className="grp"><b>Interaction</b><button id="coaster-glass" aria-pressed="true">Martini</button><button id="coaster-tip">Add tip</button></div>
      </section>


      <WhatsIncluded id="coaster" name="Meter Coaster" />
    </>
  );
}

export default memo(Coaster);
