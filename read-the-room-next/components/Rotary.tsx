"use client";

import { memo } from "react";
import { useThree } from "./useThree";
import { Frame, Spec } from "./Sheet";
import { initRotary } from "@/lib/scenes/rotary";

// Markup is static: the scene script owns this DOM after mount, so the
// component is memoised and never re-renders.
function Rotary() {
  useThree("rotary", initRotary);
  return (
    <>
      <header>
        <a className="back" href="#shop">All objects</a>
        <h1>Rotary Saying</h1>
        <p className="kind">Rotary phone</p>
        <p>A more fulfilling way to send messages, vintage style.</p>
        <Spec rows={[["Matl", "PLASTIC"], ["Room", "LIVING"], ["Dim", "6″ x 6″ x 9″"], ["No.", "RTR-LIV-03"]]} />
      </header>

      <section className="stage">
        <div className="view" id="rotary-view"><div className="load" id="rotary-load">Loading model...</div><span className="hint">Drag to turn, scroll to zoom<br />Command drag to move</span><Frame no="RTR-LIV-03" /></div>
      </section>

      <section className="ctrl">
        <div className="grp"><b>Dial</b><input id="rotary-word" className="field" type="text" placeholder="Type a message to dial" aria-label="Type a message to dial" autoComplete="off" spellCheck={false} maxLength={40} /><button id="rotary-clear">Clear</button></div>
        <div className="grp"><b>View</b><button data-v="hero" aria-pressed="true">Hero</button><button data-v="dial">Dial</button><button data-v="side">Side</button><button data-v="top">Top</button></div>
        <div className="grp"><b>Show</b><button id="rotary-lift" aria-pressed="false">Pick up</button></div>
      </section>
    </>
  );
}

export default memo(Rotary);
