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
import CookieJar from "./CookieJar";
import Rotary from "./Rotary";
import Mug from "./Mug";
import Pods from "./Pods";
import Gum from "./Gum";
import Shop from "./Shop";
import Welcome from "./Welcome";
import SiteHeader from "./SiteHeader";
import Footer from "./Footer";
import { AddToCart, CartPanel } from "./Cart";
import Checkout from "./Checkout";

const TABS = [
  { id: "blind", no: "RTR-BED-02", label: "Read Between the Blinds", kind: "Window blind", line: "Slatted blind, two printed faces" },
  { id: "coaster", no: "RTR-LIV-02", label: "Meter Coaster", kind: "Bar coaster", line: "Coaster with a tip meter" },
  { id: "switch", no: "RTR-LIV-01", label: "Mode Switch", kind: "Switch plate", line: "Light switch cover, light / dark" },
  { id: "doormat", no: "RTR-ENT-03", label: "2-Factor", kind: "Doormat", line: "Plush mat with a text CAPTCHA" },
  { id: "terms", no: "RTR-ENT-01", label: "Come In!", kind: "Doormat", line: "Plush mat with terms and conditions" },
  { id: "pillow", no: "RTR-BED-01", label: "Sleep on it", kind: "Pillowcase", line: "Cotton case embroidered with thought bubbles" },
  { id: "scales", no: "RTR-BED-01 B", label: "Pros & Cons", kind: "Pillowcase", line: "Cotton case embroidered with a pros and cons scale" },
  { id: "mailbox", no: "RTR-ENT-02", label: "New Mail", kind: "Mailbox", line: "Post mailbox with an unsubscribe geocache" },
  { id: "umbrella", no: "RTR-OBJ-03", label: "Forecast Umbrella", kind: "Umbrella", line: "White umbrella with the forecast printed underneath" },
  { id: "cookiejar", no: "RTR-KIT-01", label: "Accept Cookie Jar", kind: "Cookie jar", line: "Glass jar of cookies with a consent banner on the lid" },
  { id: "rotary", no: "RTR-LIV-03", label: "Rotary Saying", kind: "Rotary phone", line: "White rotary phone with a lettered dial" },
  { id: "mug", no: "RTR-KIT-02", label: "Please Hold", kind: "Coffee mug", line: "Ceramic mug with no flat bottom, so it has to be held" },
  { id: "pods", no: "RTR-OBJ-01", label: "Decor Pods", kind: "Earphones", line: "Earphone case with wired earphones coiled inside, for wearing only" },
  { id: "gum", no: "RTR-OBJ-02", label: "Tell Me!", kind: "Advent calendar", line: "Pack of gum, one stick a day, a kind word printed on each" },
] as const;
// "shop" is the home page: the welcome screen, then the shop below it; the product tabs open from its cards
type Tab = "shop" | "checkout" | (typeof TABS)[number]["id"];

const fromHash = (): Tab => {
  const h = window.location.hash.slice(1);
  return h === "checkout" || TABS.some((t) => t.id === h) ? (h as Tab) : "shop";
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
  // and start each page at the top; #shop (the "All objects" links) skips the welcome screen to the shop itself
  useEffect(() => {
    window.dispatchEvent(new Event("resize"));
    const shop = window.location.hash === "#shop" ? document.querySelector<HTMLElement>("#p-shop .shop") : null;
    // the shop lands right under the fixed header, its bar already down
    const nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--nav")) || 0;
    window.scrollTo(0, shop ? shop.getBoundingClientRect().top + window.scrollY - nav : 0);
  }, [tab]);


  return (
    <>
      {/* the header is on the home page (welcome and shop) only; product pages and checkout go without */}
      {tab === "shop" && <SiteHeader />}
      <div id="p-shop" hidden={tab !== "shop"}>
        <Welcome items={TABS} active={tab === "shop"} />
        <Shop items={TABS} active={tab === "shop"} />
      </div>
      <div id="p-checkout" hidden={tab !== "checkout"}>
        <Checkout items={TABS} active={tab === "checkout"} />
      </div>
      <div className={stage(tab, "blind")} id="p-blind" hidden={!shown(tab, "blind")}>
        <Blind />
        <AddToCart id="blind" />
      </div>
      <div className={stage(tab, "coaster")} id="p-coaster" hidden={!shown(tab, "coaster")}>
        <Coaster />
        <AddToCart id="coaster" />
      </div>
      <div className={stage(tab, "switch")} id="p-switch" hidden={!shown(tab, "switch")}>
        <ModeSwitch />
        <AddToCart id="switch" />
      </div>
      <div className={stage(tab, "doormat")} id="p-doormat" hidden={!shown(tab, "doormat")}>
        <Doormat />
        <AddToCart id="doormat" />
      </div>
      <div className={stage(tab, "terms")} id="p-terms" hidden={!shown(tab, "terms")}>
        <TermsMat />
        <AddToCart id="terms" />
      </div>
      <div className={stage(tab, "pillow")} id="p-pillow" hidden={!shown(tab, "pillow")}>
        <Pillow />
        <AddToCart id="pillow" />
      </div>
      <div className={stage(tab, "scales")} id="p-scales" hidden={!shown(tab, "scales")}>
        <ScalePillow />
        <AddToCart id="scales" />
      </div>
      <div className={stage(tab, "mailbox")} id="p-mailbox" hidden={!shown(tab, "mailbox")}>
        <Mailbox />
        <AddToCart id="mailbox" />
      </div>
      <div className={stage(tab, "umbrella")} id="p-umbrella" hidden={!shown(tab, "umbrella")}>
        <Umbrella />
        <AddToCart id="umbrella" />
      </div>
      <div className={stage(tab, "cookiejar")} id="p-cookiejar" hidden={!shown(tab, "cookiejar")}>
        <CookieJar />
        <AddToCart id="cookiejar" />
      </div>
      <div className={stage(tab, "rotary")} id="p-rotary" hidden={!shown(tab, "rotary")}>
        <Rotary />
        <AddToCart id="rotary" />
      </div>
      <div className={stage(tab, "mug")} id="p-mug" hidden={!shown(tab, "mug")}>
        <Mug />
        <AddToCart id="mug" />
      </div>
      <div className={stage(tab, "pods")} id="p-pods" hidden={!shown(tab, "pods")}>
        <Pods />
        <AddToCart id="pods" />
      </div>
      <div className={stage(tab, "gum")} id="p-gum" hidden={!shown(tab, "gum")}>
        <Gum />
        <AddToCart id="gum" />
      </div>
      <Footer items={TABS} />
      <CartPanel items={TABS} />
    </>
  );
}
