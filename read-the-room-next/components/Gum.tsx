"use client";

import { memo } from "react";
import { useThree } from "./useThree";
import { Eyebrow, Frame, Spec } from "./Sheet";
import { initGum } from "@/lib/scenes/gum";

// Markup is static: the scene script owns this DOM after mount, so the
// component is memoised and never re-renders.
function Gum() {
  useThree("gum", initGum);
  return (
    <>
      <header>
        <a className="back" href="#shop">All objects</a>
        <Eyebrow n="13" kind="Advent calendar" />
        <h1>Tell Me!</h1>
        <p>A pack of gum that counts down to Christmas. One stick a day, and a kind word printed on every piece. Chew on it.</p>
        <Spec rows={[["Matl", "PET, FOIL"], ["Room", "OBJECTS"], ["Dim", "5″ x 1″ x 4.6″"], ["No.", "RTR-OBJ-02"]]} />
      </header>

      <section className="stage">
        <div className="view" id="gum-view"><div className="load" id="gum-load">Loading model...</div><span className="hint">Click a stick to unwrap that day, drag to turn, scroll to zoom</span><Frame fig="13" name="Tell Me!" /></div>
        <p id="gum-msg" aria-live="polite" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0 0 0 0)" }} />
      </section>

      <section className="ctrl">
        <div className="grp"><b>View</b><button data-v="hero" aria-pressed="true">Hero</button><button data-v="front">Front</button><button data-v="side">Side</button><button data-v="top">Top</button></div>
        <div className="grp"><b>Advent</b><button id="gum-today">Today’s stick</button><button id="gum-back">Put back</button><button id="gum-lid" aria-pressed="false">Close lid</button></div>
        <div className="grp"><b>Motion</b><button id="gum-spin" aria-pressed="true">Turntable</button></div>
      </section>
    </>
  );
}

export default memo(Gum);
