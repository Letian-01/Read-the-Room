"use client";

import { memo } from "react";
import { useThree } from "./useThree";
import { Frame, Spec } from "./Sheet";
import WhatsIncluded from "./WhatsIncluded";
import { initTerms } from "@/lib/scenes/terms";

// Markup is static: the scene script owns this DOM after mount, so the
// component is memoised and never re-renders.
function TermsMat() {
  useThree("terms", initTerms);
  return (
    <>
      <header>
        <a className="back" href="#shop">All objects</a>
        <h1>Come In!</h1>
        <p className="kind">Doormat</p>
        <p>Doormat with terms and conditions.</p>
        <Spec rows={[["Matl", "POLYESTER"], ["Room", "ENTRY"], ["Dim", "24\u2033 x 36\u2033"], ["No.", "RTR-ENT-01"]]} />
      </header>

      <section className="stage">
        <div className="view" id="terms-view"><div className="load" id="terms-load">Loading model...</div><span className="hint">Drag to turn, scroll to zoom<br />Command drag to move</span><Frame no="RTR-ENT-01" /></div>
      </section>

      <section className="ctrl">
        <div className="grp"><b>Interaction</b><button data-c="decline" aria-pressed="false">Decline</button><button data-c="accept" aria-pressed="false">Accept</button></div>
      </section>

      <WhatsIncluded id="terms" name="Come In!" />
    </>
  );
}

export default memo(TermsMat);
