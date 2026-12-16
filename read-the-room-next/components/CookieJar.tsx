"use client";

import { memo } from "react";
import { useThree } from "./useThree";
import { Frame, Spec } from "./Sheet";
import { initCookieJar } from "@/lib/scenes/cookiejar";

// Markup is static: the scene script owns this DOM after mount, so the
// component is memoised and never re-renders.
function CookieJar() {
  useThree("cookiejar", initCookieJar);
  return (
    <>
      <header>
        <a className="back" href="#shop">All objects</a>
        <h1>Accept Cookie Jar</h1>
        <p className="kind">Cookie jar</p>
        <p>Accept all cookies or sneak by? A glass jar full of chocolate chip cookies, and a consent banner on the lid that defaults to yes.</p>
        <Spec rows={[["Matl", "GLASS"], ["Room", "KITCHEN"], ["Dim", "6″ x 9″"], ["No.", "RTR-KIT-01"]]} />
      </header>

      <section className="stage">
        <div className="view" id="cookiejar-view"><div className="load" id="cookiejar-load">Loading model...</div><span className="hint">Drag to turn, scroll to zoom<br />Command drag to move</span><Frame no="RTR-KIT-01" /></div>
      </section>

      <section className="ctrl">
        <div className="grp"><b>View</b><button data-v="hero" aria-pressed="true">Hero</button><button data-v="lid">Lid</button><button data-v="front">Front</button><button data-v="side">Side</button></div>
        <div className="grp"><b>Cookies</b><button id="cookiejar-accept" aria-pressed="false">Accept all</button><button id="cookiejar-reject" aria-pressed="false">Reject non-essential</button></div>
      </section>
    </>
  );
}

export default memo(CookieJar);
