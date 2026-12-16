"use client";

import { memo } from "react";
import { useThree } from "./useThree";
import { Frame, Spec } from "./Sheet";
import { initUmbrella } from "@/lib/scenes/umbrella";

// Markup is static: the scene script owns this DOM after mount, so the
// component is memoised and never re-renders.
function Umbrella() {
  useThree("umbrella", initUmbrella);
  return (
    <>
      <header>
        <a className="back" href="#shop">All objects</a>
        <h1>Forecast Umbrella</h1>
        <p className="kind">Umbrella</p>
        <p>Get the forecast in real time. Plain white outside, with a live forecast app underneath, so it only shows once it's open.</p>
        <Spec rows={[["Matl", "--"], ["Room", "OBJECTS"], ["Dim", "37″"], ["No.", "RTR-OBJ-03"]]} />
      </header>

      <section className="stage">
        <div className="view" id="umbrella-view"><div className="load" id="umbrella-load">Loading model...</div><span className="hint">Drag to turn, scroll to zoom<br />Command drag to move</span><Frame no="RTR-OBJ-03" /></div>
      </section>

      <section className="ctrl">
        <div className="grp"><b>View</b><button data-v="hero" aria-pressed="true">Hero</button><button data-v="under">Underneath</button><button data-v="top">Top</button><button data-v="side">Side</button><button data-v="handle">Handle</button></div>
        <div className="grp"><b>Show</b><button id="umbrella-open" aria-pressed="true">Open</button></div>
      </section>
    </>
  );
}

export default memo(Umbrella);
