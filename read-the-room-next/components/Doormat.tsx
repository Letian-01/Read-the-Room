"use client";

import { memo } from "react";
import { useThree } from "./useThree";
import { Eyebrow, Frame, Spec } from "./Sheet";
import { initDoormat } from "@/lib/scenes/doormat";

// Markup is static: the scene script owns this DOM after mount, so the
// component is memoised and never re-renders.
function Doormat() {
  useThree("doormat", initDoormat);
  return (
    <>
      <header>
        <a className="back" href="#shop">All objects</a>
        <Eyebrow n="04" kind="Doormat" />
        <h1>CAPTCHA Doormat</h1>
        <p>A white plush doormat printed with a wavy text CAPTCHA that reads &ldquo;Read the Room&rdquo;. Type the word above before you come in. Try it below and the mat prints what you type.</p>
        <Spec rows={[["Type", "Plush doormat"], ["Backing", "Latex, non-slip"], ["Print", "Text CAPTCHA"], ["Answer", "Read the Room"]]} />
      </header>

      <section className="stage">
        <div className="view" id="doormat-view"><div className="load" id="doormat-load">Loading model...</div><span className="hint">Type the word below, drag to turn, scroll to zoom</span><Frame fig="04" name="CAPTCHA Doormat" /></div>
      </section>

      <section className="ctrl">
        <div className="grp"><b>Type</b><input id="doormat-word" className="field" type="text" placeholder="Type the word above" aria-label="Type the word printed on the mat" autoComplete="off" spellCheck={false} maxLength={24} /><button id="doormat-verify">Verify</button></div>
        <div className="grp"><b>View</b><button data-v="hero" aria-pressed="true">Hero</button><button data-v="top">Top</button><button data-v="edge">Edge</button><button data-v="close">Close-up</button></div>
        <div className="grp"><b>Show</b><button id="doormat-spin" aria-pressed="true">Turntable</button></div>
      </section>
    </>
  );
}

export default memo(Doormat);
