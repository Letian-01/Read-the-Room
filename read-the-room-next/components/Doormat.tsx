"use client";

import { memo } from "react";
import { useThree } from "./useThree";
import { Frame, Spec } from "./Sheet";
import WhatsIncluded from "./WhatsIncluded";
import { initDoormat } from "@/lib/scenes/doormat";

// Markup is static: the scene script owns this DOM after mount, so the
// component is memoised and never re-renders.
function Doormat() {
  useThree("doormat", initDoormat);
  return (
    <>
      <header>
        <a className="back" href="#shop">All objects</a>
        <h1>2-Factor</h1>
        <p className="kind">Doormat</p>
        <p>Doormat with the timeless two-factor authentication: CAPTCHA.</p>
        <Spec rows={[["Matl", "POLYESTER"], ["Room", "ENTRY"], ["Dim", "24\u2033 x 36\u2033"], ["No.", "RTR-ENT-03"]]} />
      </header>

      <section className="stage">
        <div className="view" id="doormat-view"><div className="load" id="doormat-load">Loading model...</div><span className="hint">Drag to turn, scroll to zoom<br />Command drag to move</span><Frame no="RTR-ENT-03" /></div>
      </section>

      <section className="ctrl">
        <div className="grp"><b>Interaction</b><input id="doormat-word" className="field" type="text" placeholder="Type the word above" aria-label="Type the word printed on the mat" autoComplete="off" spellCheck={false} maxLength={24} /><button id="doormat-verify">Verify</button></div>
      </section>

      <WhatsIncluded id="doormat" name="2-Factor" />
    </>
  );
}

export default memo(Doormat);
