// Home page: the shop index. Each card links to its product tab by hash,
// so Products' hashchange handler opens the matching tab.

import { useEffect, useRef, useState } from "react";
import Logo from "./Logo";
import { CartButton } from "./Cart";
import { OFFSTAGE_ZOOM } from "./useThree";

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

// crop tighter on the smaller objects so each fills its card
const ZOOM: Record<string, number> = { switch: 0.72, doormat: 0.9, terms: 0.9, pillow: 1.12, scales: 1.12, umbrella: 0.86 };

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

export default function Shop({ items, active }: { items: readonly ShopItem[]; active: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const [cat, setCat] = useState<string | null>(null);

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
      <header className="shop-head">
        <h1 className="shop-logo">
          <button type="button" className="theme-toggle" onClick={toggleTheme} aria-label="Read the Room. Switch between light and dark mode">
            <Logo />
          </button>
        </h1>
        <p>Objects that read the room. Each one is a live 3D model: pick a product to turn it, flip it and read it up close.</p>
      </header>
      <div className="shop-bar">
        <div className="cats" role="group" aria-label="Category">
          <b>Category</b>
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
      </div>
      <ul className="shop-grid">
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
