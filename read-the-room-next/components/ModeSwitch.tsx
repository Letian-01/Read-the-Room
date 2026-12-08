"use client";

import { memo } from "react";
import { useThree } from "./useThree";
import { Eyebrow, Frame, Spec } from "./Sheet";
import { initSwitch } from "@/lib/scenes/switch";

// Markup is static: the scene script owns this DOM after mount, so the
// component is memoised and never re-renders.
function ModeSwitch() {
  useThree("switch", initSwitch);
  return (
    <>
      <header>
        <a className="back" href="#shop">All objects</a>
        <Eyebrow n="03" kind="Switch plate" />
        <h1>Mode Switch</h1>
        <p>A light switch cover where the toggle reads Light Mode and Dark Mode instead of on and off. Flip it here and this page flips with it.</p>
        <Spec rows={[["Type", "Light switch cover"], ["States", "Light / Dark"], ["Linked to", "This page"], ["Dark mode", "Glow print"]]} />
      </header>

      <section className="stage">
        <div className="view" id="switch-view"><div className="load" id="switch-load">Loading model...</div><span className="hint">Click the switch to flip it, drag to turn, scroll to zoom</span><Frame fig="03" name="Mode Switch" /></div>
      </section>

      <section className="ctrl">
        <div className="grp"><b>Mode</b><button data-m="light" aria-pressed="true">Light mode</button><button data-m="dark" aria-pressed="false">Dark mode</button></div>
        <div className="grp"><b>View</b><button data-v="front" aria-pressed="true">Front</button><button data-v="hero">Angle</button><button data-v="side">Side</button><button data-v="close">Close-up</button></div>
        <div className="grp"><b>Show</b><button id="switch-spin" aria-pressed="true">Turntable</button></div>
      </section>

    </>
  );
}

export default memo(ModeSwitch);
