// Home page: the shop index. Each card links to its product tab by hash,
// so Products' hashchange handler opens the matching tab.

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { DRAWER_ID } from "./SiteHeader";
import { CartButton } from "./Cart";
import { OFFSTAGE_ZOOM } from "./useThree";
import Floorplan from "./Floorplan";

// crop tighter on the smaller objects so each fills its card
export const ZOOM: Record<string, number> = { switch: 0.72, doormat: 0.9, terms: 0.9, pillow: 1.12, scales: 1.12, umbrella: 0.86, rotary: 0.68, mug: 0.8, pods: 0.6, gum: 0.85 };

export type ShopItem = { id: string; no: string; label: string; kind: string; line: string };

// the rooms, colour coded as on the product tags; the room code sits in each catalogue no. (RTR-BED-01)
// in the order the category bar lists them, and the order the shop shows its products in under All objects
const ROOMS = [
  { code: "ENT", label: "Entry" },
  { code: "LIV", label: "Living room" },
  { code: "BED", label: "Bedroom" },
  { code: "OBJ", label: "Object" },
  { code: "KIT", label: "Kitchen" },
] as const;
const room = (p: ShopItem) => p.no.split("-")[1];
// the products room by room in the category bar's order, and by catalogue no. within a room (ENT-01, ENT-02...)
const ROOM_ORDER: readonly string[] = ROOMS.map((r) => r.code);
const byRoom = (items: readonly ShopItem[]) =>
  [...items].sort((a, b) => ROOM_ORDER.indexOf(room(a)) - ROOM_ORDER.indexOf(room(b)) || a.no.localeCompare(b.no));
// the FLOORPLAN tab swaps the shop grid for the floorplan (Floorplan.tsx)
const FLOOR = "FLOORPLAN";

// how far ahead of the shop the category bar drops out of the header, so it is down before the shop arrives
export const DROP_LEAD = 200;
// how much scrolling the drop is spread over, so the bar slides in more gently than the page moves
const DROP_SPAN = 150;

export default function Shop({ items, active }: { items: readonly ShopItem[]; active: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const [cat, setCat] = useState<string | null>(null);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  // On the floorplan the welcome screen is taken out (html[data-floor]), so the page starts at the shop and can't
  // scroll back up to it; the bar is down and the plan fills the screen below it. Leaving the floorplan puts the
  // welcome back and keeps the shop where it was, under the header.
  useEffect(() => {
    if (cat !== FLOOR || !active) return;
    const html = document.documentElement;
    const nav = () => parseFloat(getComputedStyle(html).getPropertyValue("--nav")) || 0;
    html.setAttribute("data-floor", "");
    window.scrollTo(0, 0);
    window.dispatchEvent(new Event("scroll"));
    return () => {
      html.removeAttribute("data-floor");
      const shop = root.current;
      if (shop?.offsetParent) window.scrollTo(0, shop.getBoundingClientRect().top + window.scrollY - nav());
      window.dispatchEvent(new Event("scroll"));
    };
  }, [cat, active]);

  // while the shop is the page, its bar sits in the header's drawer
  useEffect(() => {
    setSlot(active ? document.getElementById(DRAWER_ID) : null);
  }, [active]);

  // Scroll-linked (DROP_LEAD px early): the bar drops out of the header as the top of the shop rises to meet it. It starts once
  // the shop is a bar's height below the header and is fully down when the shop reaches the header,
  // so its own place (.shop-bar-slot) is under it by then. Scrolling back up draws it back in.
  useEffect(() => {
    if (!active || !slot) return;
    let raf = 0;
    const set = () => {
      raf = 0;
      const shop = root.current;
      const bar = slot.firstElementChild as HTMLElement | null;
      if (!shop || !bar) return;
      const nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--nav")) || 0;
      const h = bar.offsetHeight || 1;
      const k = Math.min(1, Math.max(0, (nav + h + DROP_LEAD - shop.getBoundingClientRect().top) / DROP_SPAN));
      document.documentElement.style.setProperty("--bar-h", `${h}px`);
      slot.style.setProperty("--drop", String(k));
      slot.toggleAttribute("data-open", k > 0);
    };
    const req = () => {
      if (!raf) raf = requestAnimationFrame(set);
    };
    set();
    window.addEventListener("scroll", req, { passive: true });
    window.addEventListener("resize", req);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", req);
      window.removeEventListener("resize", req);
      slot.removeAttribute("data-open");
    };
  }, [active, slot]);

  // copy a centred square from each live product canvas into its card
  useEffect(() => {
    if (!active) return;
    let raf = 0;
    const tick = () => {
      root.current?.querySelectorAll<HTMLCanvasElement>("canvas[data-src]").forEach((dst) => {
        const src = document.querySelector<HTMLCanvasElement>(`#p-${dst.dataset.src} .view canvas`);
        // a phone's viewer that is off screen gives up its context (lib/scenes/studio.js): keep the card's last picture
        if (!src || !src.width || !src.height || "idle" in src.dataset) return;
        const box = dst.getBoundingClientRect();
        const px = Math.round(box.width * Math.min(devicePixelRatio, 2));
        if (!px) return;
        if (dst.width !== px) dst.width = dst.height = px;
        // the off-screen camera is pulled back by OFFSTAGE_ZOOM and the canvas spans the full card
        // instead of its inner 88%, so crop in to match and the model keeps its size
        const s = (Math.min(src.width, src.height) * (ZOOM[dst.dataset.src ?? ""] ?? 1) * OFFSTAGE_ZOOM) / 0.88;
        const x = dst.getContext("2d");
        if (!x) return;
        x.imageSmoothingEnabled = !src.classList.contains("px");
        x.clearRect(0, 0, px, px);
        x.drawImage(src, (src.width - s) / 2, (src.height - s) / 2, s, s, 0, 0, px, px);
        dst.dataset.live = "";
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active]);

  return (
    <div className="shop" ref={root}>
      {/* the category / cart bar lives in the fixed header's drawer; this keeps its place at the top of the shop */}
      <div className="shop-bar-slot" aria-hidden="true" />
      {slot &&
        createPortal(
          <div className="shop-bar">
            <div className="cats" role="group" aria-label="Category">
              <b>Category</b>
              <button type="button" aria-pressed={cat === FLOOR} onClick={() => setCat(cat === FLOOR ? null : FLOOR)}>
                Floorplan
              </button>
              <button type="button" aria-pressed={cat === null} onClick={() => setCat(null)}>
                All objects
              </button>
              {ROOMS.map((r) => {
                const n = items.filter((p) => room(p) === r.code).length;
                return (
                  <button key={r.code} type="button" data-room={r.code} aria-pressed={cat === r.code} disabled={!n} onClick={() => setCat(cat === r.code ? null : r.code)}>
                    <i aria-hidden="true" />
                    {r.label}
                  </button>
                );
              })}
            </div>
            <CartButton />
          </div>,
          slot,
        )}
      {cat === FLOOR && <Floorplan items={items} />}
      <ul className="shop-grid" hidden={cat === FLOOR}>
        {byRoom(items).map((p, i) => (
          <li key={p.id} hidden={cat !== null && room(p) !== cat}>
            <a href={`#${p.id}`} className="card">
              <span className="card-img">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/thumbs/${p.id}.webp`} alt="" width={640} height={640} />
                <canvas data-src={p.id} aria-hidden="true" />
              </span>
              <span className="card-foot">
                <span>
                  <strong>{p.label}</strong>
                  <small>{p.kind}</small>
                </span>
                <span className="card-go" aria-hidden="true">
                  View
                </span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
