"use client";

import { memo } from "react";
import { useThree } from "./useThree";
import { Frame, Spec } from "./Sheet";
import WhatsIncluded from "./WhatsIncluded";
import { initSwitch } from "@/lib/scenes/switch";

// Markup is static: the scene script owns this DOM after mount, so the
// component is memoised and never re-renders.
function ModeSwitch() {
  useThree("switch", initSwitch);
  return (
    <>
      <header>
        <a className="back" href="#shop">All objects</a>
        <h1>Mode Switch</h1>
        <p className="kind">Switch plate</p>
        <p>Physical light switch that toggles between light and dark mode.</p>
        <Spec rows={[["Matl", "NYLON"], ["Room", "LIVING"], ["Dim", "4\u2033 x 6\u2033"], ["No.", "RTR-LIV-01"]]} />
      </header>

      <section className="stage">
        <div className="view" id="switch-view"><div className="load" id="switch-load">Loading model...</div><span className="hint">Drag to turn, scroll to zoom<br />Command drag to move</span><Frame no="RTR-LIV-01" /></div>
      </section>

      <section className="ctrl">
        <div className="grp"><b>Interaction</b><button data-m="light" aria-pressed="true">Light mode</button><button data-m="dark" aria-pressed="false">Dark mode</button></div>
      </section>


      <WhatsIncluded id="switch" name="Mode Switch" />
    </>
  );
}

export default memo(ModeSwitch);
