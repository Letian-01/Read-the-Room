// Home page: the shop index. Each card links to its product tab by hash,
// so Products' hashchange handler opens the matching tab.

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { DRAWER_ID } from "./SiteHeader";
import { CartButton } from "./Cart";
import { OFFSTAGE_ZOOM } from "./useThree";

// crop tighter on the smaller objects so each fills its card
export const ZOOM: Record<string, number> = { switch: 0.72, doormat: 0.9, terms: 0.9, pillow: 1.12, scales: 1.12, umbrella: 0.86, rotary: 0.68 };

export type ShopItem = { id: string; no: string; label: string; kind: string; line: string };

// the rooms, colour coded as on the product tags; the room code sits in each catalogue no. (RTR-BED-01)
const ROOMS = [
  { code: "KIT", label: "Kitchen" },
  { code: "BED", label: "Bedroom" },
  { code: "LIV", label: "Living room" },
  { code: "ENT", label: "Entry" },
  { code: "OBJ", label: "Object" },
] as const;
const room = (p: ShopItem) => p.no.split("-")[1];
// the FLOORPLAN tab swaps the shop grid for the floorplan (the FLOORPLAN artboard), drawn inline so its text takes the site's TWK Burns
const FLOOR = "FLOORPLAN";

// how far ahead of the shop the category bar drops out of the header, so it is down before the shop arrives
export const DROP_LEAD = 200;
// how much scrolling the drop is spread over, so the bar slides in more gently than the page moves
const DROP_SPAN = 150;

export default function Shop({ items, active }: { items: readonly ShopItem[]; active: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const [cat, setCat] = useState<string | null>(null);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const [plan, setPlan] = useState("");

  useEffect(() => {
    if (cat !== FLOOR || plan) return;
    fetch("/floorplan/floorplan.svg")
      .then((r) => r.text())
      .then((t) => setPlan(t.slice(t.indexOf("<svg"))));
  }, [cat, plan]);

  // the artboard has empty space around the plan: crop the viewBox to the drawing so it sits centred in its box,
  // and bring the box up under the header so the whole plan fills the screen below the bar
  useEffect(() => {
    if (cat !== FLOOR || !plan) return;
    const svg = root.current?.querySelector<SVGSVGElement>(".floorplan svg");
    if (svg && !svg.dataset.cropped) {
      const b = svg.getBBox();
      const m = Math.max(b.width, b.height) * 0.02;
      svg.setAttribute("viewBox", `${b.x - m} ${b.y - m} ${b.width + 2 * m} ${b.height + 2 * m}`);
      svg.dataset.cropped = "";
    }
    const shop = root.current;
    if (!shop) return;
    const nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--nav")) || 0;
    window.scrollTo({ top: shop.getBoundingClientRect().top + window.scrollY - nav, behavior: "smooth" });
  }, [cat, plan]);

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
        if (!src || !src.width || !src.height) return;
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
      {cat === FLOOR && <div className="floorplan" role="img" aria-label="Floorplan" dangerouslySetInnerHTML={{ __html: plan }} />}
      <ul className="shop-grid" hidden={cat === FLOOR}>
        {items.map((p, i) => (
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
