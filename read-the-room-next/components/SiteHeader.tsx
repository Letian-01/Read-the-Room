// The one header on the site, fixed to the top of the home page (welcome and shop): the logo (which flips light / dark) and the line.
// Under it hangs a drawer the shop fills with its category / cart bar (Shop portals the bar in); the shop slides
// the bar down out of the header as it scrolls up to meet it, and back up into it on the way back to the welcome screen.
// The header's height goes to --nav, so the page sizes and offsets itself below it; without the header --nav is 0.

import { useEffect, useRef } from "react";
import Logo from "./Logo";

// The logo flips light / dark. It goes through the Mode Switch's own buttons
// so the switch model, its lighting and the page theme stay in step.
function toggleTheme() {
  const root = document.documentElement;
  const dark = (root.dataset.theme ?? (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light")) === "dark";
  const next = dark ? "light" : "dark";
  const btn = document.querySelector<HTMLButtonElement>(`#p-switch [data-m="${next}"]`);
  if (btn) btn.click();
  else root.dataset.theme = next;
}

export const DRAWER_ID = "site-drawer";

export default function SiteHeader() {
  const top = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = top.current!;
    const set = () => document.documentElement.style.setProperty("--nav", `${el.offsetHeight}px`);
    set();
    const ro = new ResizeObserver(set);
    ro.observe(el);
    return () => {
      ro.disconnect();
      document.documentElement.style.setProperty("--nav", "0px");
    };
  }, []);

  return (
    <header className="site-head">
      <div className="site-top" ref={top}>
        <h1 className="site-logo">
          <button type="button" className="theme-toggle" onClick={toggleTheme} aria-label="Read the Room. Switch between light and dark mode">
            <Logo />
          </button>
        </h1>
        <p>Full product line based on idioms: the objects, how they’re packaged or presented, and how we reference them.</p>
      </div>
      <div className="site-drawer" id={DRAWER_ID} />
    </header>
  );
}
