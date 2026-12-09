"use client";

import { useEffect, useState } from "react";
import Blind from "./Blind";
import Coaster from "./Coaster";
import ModeSwitch from "./ModeSwitch";
import Doormat from "./Doormat";
import TermsMat from "./TermsMat";
import Pillow from "./Pillow";
import ScalePillow from "./ScalePillow";
import Mailbox from "./Mailbox";
import Umbrella from "./Umbrella";
import Shop from "./Shop";

const TABS = [
  { id: "blind", label: "Read Between the Blinds", kind: "Window blind", line: "Slatted blind, two printed faces" },
  { id: "coaster", label: "Meter Coaster", kind: "Bar coaster", line: "Coaster with a tip meter" },
  { id: "switch", label: "Mode Switch", kind: "Switch plate", line: "Light switch cover, light / dark" },
  { id: "doormat", label: "2-Factor", kind: "Doormat", line: "Plush mat with a text CAPTCHA" },
  { id: "terms", label: "Come In!", kind: "Doormat", line: "Plush mat with terms and conditions" },
  { id: "pillow", label: "Pillowcase", kind: "Pillowcase", line: "Cotton case embroidered with thought bubbles" },
  { id: "scales", label: "Pillowcase, Scales", kind: "Pillowcase", line: "Cotton case embroidered with a pros and cons scale" },
  { id: "mailbox", label: "New Mail", kind: "Mailbox", line: "Post mailbox with an unsubscribe geocache" },
  { id: "umbrella", label: "Umbrella", kind: "Umbrella", line: "White umbrella with the forecast printed underneath" },
] as const;
// "shop" is the home page; the product tabs open from its cards
type Tab = "shop" | (typeof TABS)[number]["id"];

const fromHash = (): Tab => {
  const h = window.location.hash.slice(1);
  return TABS.some((t) => t.id === h) ? (h as Tab) : "shop";
};

// On the shop page every product scene keeps rendering off screen (its
// loop pauses only while hidden), and the shop cards copy those live frames.
const shown = (tab: Tab, id: Tab) => tab === id || tab === "shop";
const stage = (tab: Tab, id: Tab) => (tab === "shop" ? "prod offstage" : "prod");

export default function Products() {
  const [tab, setTab] = useState<Tab>("shop");

  useEffect(() => {
    const show = () => setTab(fromHash());
    show();
    window.addEventListener("hashchange", show);
    return () => window.removeEventListener("hashchange", show);
  }, []);

  // canvases in a hidden tab have no size; nudge them to re-measure
  // and start each page at the top
  useEffect(() => {
    window.dispatchEvent(new Event("resize"));
    window.scrollTo(0, 0);
  }, [tab]);


  return (
    <>
      <div id="p-shop" hidden={tab !== "shop"}>
        <Shop items={TABS} active={tab === "shop"} />
      </div>
      <div className={stage(tab, "blind")} id="p-blind" hidden={!shown(tab, "blind")}>
        <Blind />
      </div>
      <div className={stage(tab, "coaster")} id="p-coaster" hidden={!shown(tab, "coaster")}>
        <Coaster />
      </div>
      <div className={stage(tab, "switch")} id="p-switch" hidden={!shown(tab, "switch")}>
        <ModeSwitch />
      </div>
      <div className={stage(tab, "doormat")} id="p-doormat" hidden={!shown(tab, "doormat")}>
        <Doormat />
      </div>
      <div className={stage(tab, "terms")} id="p-terms" hidden={!shown(tab, "terms")}>
        <TermsMat />
      </div>
      <div className={stage(tab, "pillow")} id="p-pillow" hidden={!shown(tab, "pillow")}>
        <Pillow />
      </div>
      <div className={stage(tab, "scales")} id="p-scales" hidden={!shown(tab, "scales")}>
        <ScalePillow />
      </div>
      <div className={stage(tab, "mailbox")} id="p-mailbox" hidden={!shown(tab, "mailbox")}>
        <Mailbox />
      </div>
      <div className={stage(tab, "umbrella")} id="p-umbrella" hidden={!shown(tab, "umbrella")}>
        <Umbrella />
      </div>
    </>
  );
}
