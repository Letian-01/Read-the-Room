"use client";

import { memo } from "react";
import { useThree } from "./useThree";
import { Eyebrow, Frame, Spec } from "./Sheet";
import { initMailbox } from "@/lib/scenes/mailbox";

// Markup is static: the scene script owns this DOM after mount, so the
// component is memoised and never re-renders.
function Mailbox() {
  useThree("mailbox", initMailbox);
  return (
    <>
      <header>
        <a className="back" href="#shop">All objects</a>
        <Eyebrow n="08" kind="Mailbox" />
        <h1>New Mail</h1>
        <p>Mailbox with an unsubscribe option hidden behind geocaching problem-solving.</p>
        <Spec rows={[["Matl", "STEEL, WOOD"], ["Room", "ENTRY"], ["Dim", "17″ x 7″ x 57″"], ["No.", "RTR-ENT-02"]]} />
      </header>

      <section className="stage">
        <div className="view" id="mailbox-view"><div className="load" id="mailbox-load">Loading model...</div><span className="hint">Click the box to open it or the flag to raise it, drag to turn, scroll to zoom</span><Frame fig="08" name="Mailbox" /></div>
      </section>

      <section className="ctrl">
        <div className="grp"><b>View</b><button data-v="hero" aria-pressed="true">Hero</button><button data-v="side">Side</button><button data-v="front">Door</button><button data-v="close">Close-up</button><button data-v="full">Full</button></div>
        <div className="grp"><b>Show</b><button id="mailbox-lid" aria-pressed="false">Open lid</button><button id="mailbox-flag" aria-pressed="false">Raise flag</button></div>
        <div className="grp"><b>Motion</b><button id="mailbox-spin" aria-pressed="true">Turntable</button></div>
      </section>
    </>
  );
}

export default memo(Mailbox);
