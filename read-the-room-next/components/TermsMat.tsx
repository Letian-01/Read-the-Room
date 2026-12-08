"use client";

import { memo } from "react";
import { useThree } from "./useThree";
import { Eyebrow, Frame, Spec } from "./Sheet";
import { initTerms } from "@/lib/scenes/terms";

// Markup is static: the scene script owns this DOM after mount, so the
// component is memoised and never re-renders.
function TermsMat() {
  useThree("terms", initTerms);
  return (
    <>
      <header>
        <a className="back" href="#shop">All objects</a>
        <Eyebrow n="05" kind="Doormat" />
        <h1>Terms and Conditions Doormat</h1>
        <p>A white plush doormat printed with a wall of terms and conditions and two buttons, Decline and Accept. By stepping on it, you agree. Nobody reads it anyway.</p>
        <Spec rows={[["Type", "Plush doormat"], ["Backing", "Latex, non-slip"], ["Print", "Terms + 2 buttons"], ["Read by", "Nobody"]]} />
      </header>

      <section className="stage">
        <div className="view" id="terms-view"><div className="load" id="terms-load">Loading model...</div><span className="hint">Click Accept or Decline on the mat, drag to turn, scroll to zoom</span><Frame fig="05" name="T&amp;C Doormat" /></div>
      </section>

      <section className="ctrl">
        <div className="grp"><b>Answer</b><button data-c="decline" aria-pressed="false">Decline</button><button data-c="accept" aria-pressed="false">Accept</button></div>
        <div className="grp"><b>View</b><button data-v="hero" aria-pressed="true">Hero</button><button data-v="top">Top</button><button data-v="edge">Edge</button><button data-v="close">Close-up</button></div>
        <div className="grp"><b>Show</b><button id="terms-spin" aria-pressed="true">Turntable</button></div>
      </section>
    </>
  );
}

export default memo(TermsMat);
