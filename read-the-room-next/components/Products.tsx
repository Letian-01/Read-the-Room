"use client";

import { useEffect, useState } from "react";
import Blind from "./Blind";
import Coaster from "./Coaster";
import ModeSwitch from "./ModeSwitch";

const TABS = [
  { id: "blind", label: "Read Between the Lines" },
  { id: "coaster", label: "Meter Coaster" },
  { id: "switch", label: "Mode Switch" },
] as const;
type Tab = (typeof TABS)[number]["id"];

const fromHash = (): Tab => {
  const h = window.location.hash.slice(1);
  return h === "coaster" || h === "switch" ? h : "blind";
};

export default function Products() {
  const [tab, setTab] = useState<Tab>("blind");

  useEffect(() => {
    const show = () => setTab(fromHash());
    show();
    window.addEventListener("hashchange", show);
    return () => window.removeEventListener("hashchange", show);
  }, []);

  // canvases in a hidden tab have no size; nudge them to re-measure
  useEffect(() => {
    window.dispatchEvent(new Event("resize"));
  }, [tab]);

  return (
    <>
      <nav className="tabs" aria-label="Products">
        <div>
          <b>Products</b>
          {TABS.map((t) => (
            <a key={t.id} href={`#${t.id}`} data-p={t.id} aria-current={tab === t.id ? "page" : undefined}>
              {t.label}
            </a>
          ))}
        </div>
      </nav>
      <div className="prod" id="p-blind" hidden={tab !== "blind"}>
        <Blind />
      </div>
      <div className="prod" id="p-coaster" hidden={tab !== "coaster"}>
        <Coaster />
      </div>
      <div className="prod" id="p-switch" hidden={tab !== "switch"}>
        <ModeSwitch />
      </div>
    </>
  );
}
