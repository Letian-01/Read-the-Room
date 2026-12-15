"use client";

import { memo } from "react";
import { useThree } from "./useThree";
import { Eyebrow, Frame, Spec } from "./Sheet";
import { initRotary } from "@/lib/scenes/rotary";

// Markup is static: the scene script owns this DOM after mount, so the
// component is memoised and never re-renders.
function Rotary() {
  useThree("rotary", initRotary);
  return (
    <>
      <header>
        <a className="back" href="#shop">All objects</a>
        <Eyebrow n="10" kind="Rotary phone" />
        <h1>Rotary Saying</h1>
        <p>A more fulfilling way to send messages, vintage style.</p>
        <Spec rows={[["Matl", "PLASTIC"], ["Room", "LIVING"], ["Dim", "6″ x 6″ x 9″"], ["No.", "RTR-LIV-03"]]} />
      </header>

      <section className="stage">
        <div className="view" id="rotary-view"><div className="load" id="rotary-load">Loading model...</div><span className="hint">Click a letter to dial it, click the handset to pick it up, drag to turn, scroll to zoom</span><Frame fig="10" name="Rotary Phone" /></div>
      </section>

      <section className="ctrl">
        <div className="grp"><b>Dial</b><input id="rotary-word" className="field" type="text" placeholder="Type a message to dial" aria-label="Type a message to dial" autoComplete="off" spellCheck={false} maxLength={40} /><button id="rotary-clear">Clear</button></div>
        <div className="grp"><b>View</b><button data-v="hero" aria-pressed="true">Hero</button><button data-v="dial">Dial</button><button data-v="side">Side</button><button data-v="top">Top</button></div>
        <div className="grp"><b>Show</b><button id="rotary-lift" aria-pressed="false">Pick up</button></div>
        <div className="grp"><b>Motion</b><button id="rotary-spin" aria-pressed="true">Turntable</button></div>
      </section>
    </>
  );
}

export default memo(Rotary);
