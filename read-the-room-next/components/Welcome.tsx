// Welcome page: the top of the home page, above the shop.
// One product at a time turns, on its own with no text or ground; after a half turn it dissolves into
// the next product: a plain, even crossfade with both still turning and both at full size, so
// the next one simply appears where the last one was. No blur or filters, which step and pixelate.
// The turn is one continuous circle across products: the first starts facing front and turns 0–180°,
// the next picks up at exactly the angle the last one reached and turns 180–360°, and so on.
// The models are the live product scenes the shop cards already copy from.

import { useEffect, useRef, useState } from "react";
import { Spherical, Vector3 } from "three";
import { DROP_LEAD, ZOOM, type ShopItem } from "./Shop";
import { OFFSTAGE_ZOOM, controlsFor } from "./useThree";
import "./welcome.css";

const TURN_MS = 14400; // the turning pace: one full turn takes this long, whatever the screen's frame rate
const SWAP_AT = Math.PI; // each product dissolves into the next after a half turn
const MORPH_MS = 1800; // the dissolve, start to finish
const STILL_MS = 6000; // with reduced motion: no turning, a plain swap every few seconds

// put a viewer's camera at this azimuth around its target, keeping its distance and height
const _off = new Vector3();
const _sph = new Spherical();
function setAzimuth(c: NonNullable<ReturnType<typeof controlsFor>>, az: number) {
  _off.copy(c.object.position).sub(c.target);
  _sph.setFromVector3(_off);
  _sph.theta = az;
  _off.setFromSpherical(_sph);
  c.object.position.copy(c.target).add(_off);
  c.update();
}

// the one circle every product shares: its angle now, and the angle the showing product came in at.
// Kept outside the component so a re-render or remount carries on round the circle instead of starting over.
const circle = { angle: 0, seg: 0 };

const srcCanvas = (id: string) => document.querySelector<HTMLCanvasElement>(`#p-${id} .view canvas`);

// Where each product sits in the shop-card crop as it turns, measured in the browser every 30° of each half turn:
// [width, height, centre x over the first half turn (0–180°), centre x over the second (180–360°), centre y]
// of its outline, as fractions of the square. A product shows for one half turn, so it is centred on that half.
const BOX: Record<string, [number, number, number, number, number]> = {
  blind: [0.61, 0.845, 0.5, 0.5, 0.513],
  coaster: [0.71, 0.665, 0.535, 0.463, 0.488],
  switch: [0.465, 0.85, 0.498, 0.503, 0.5],
  doormat: [0.94, 0.495, 0.5, 0.5, 0.563],
  terms: [0.94, 0.495, 0.5, 0.5, 0.563],
  pillow: [0.93, 0.475, 0.5, 0.5, 0.573],
  scales: [0.93, 0.475, 0.5, 0.5, 0.573],
  mailbox: [0.5, 0.82, 0.5, 0.5, 0.485],
  umbrella: [0.95, 0.81, 0.5, 0.5, 0.595],
  cookiejar: [0.73, 0.7, 0.49, 0.51, 0.555],
  rotary: [0.79, 0.7, 0.5, 0.5, 0.53],
  mug: [0.57, 0.52, 0.5, 0.5, 0.45],
  pods: [0.5, 0.6, 0.5, 0.5, 0.5],
  gum: [0.86, 0.65, 0.48, 0.52, 0.54],
};
// Sizes are shares of the stage's height (the space between the header and the "Shop all objects" bar).
const MASS = 0.9; // the size every product aims for: the geometric mean of its outline's width and height
const MAX_H = 0.92; // but never taller than this, so the top and bottom keep some room
const MAX_W = 0.9; // nor wider than this share of the stage's width (narrow screens)
// small objects read too big blown up to the same mass as the rest: scale these down on the welcome stage
const SIZE: Record<string, number> = { mug: 0.8, pods: 0.72 };
const OPTICAL_Y = 0.48; // a touch above the middle, where the eye takes the centre to be

// which half turn a product shows for, from the angle it came in at: 0 for 0–180°, 1 for 180–360°
const halfOf = (seg: number) => Math.abs(Math.round(-seg / Math.PI)) % 2;

// draw a product's live canvas into the stage (w × h): its outline at the target size, its middle on the
// stage's centre line and its optical centre a touch above the middle. The stage is wider than it is tall, so
// the flat, wide products can run out past a square to the sides.
function drawProduct(x: CanvasRenderingContext2D, id: string, w: number, h: number, half: number) {
  const src = srcCanvas(id);
  if (!src || !src.width || !src.height) return false;
  const s = (Math.min(src.width, src.height) * (ZOOM[id] ?? 1) * OFFSTAGE_ZOOM) / 0.88; // the shop-card crop
  const [bw, bh, cx0, cx1, cy] = BOX[id] ?? [1, 1, 0.5, 0.5, 0.5];
  const k = Math.min(MASS / Math.sqrt(bw * bh), MAX_H / bh, (MAX_W * w) / h / bw) * (SIZE[id] ?? 1);
  const c = s / k; // source pixels per stage height
  const sw = (c * w) / h;
  const cx = src.width / 2 + ((half ? cx1 : cx0) - 0.5) * s;
  const sy = src.height / 2 + (cy - 0.5) * s - OPTICAL_Y * c;
  x.imageSmoothingEnabled = !src.classList.contains("px");
  x.drawImage(src, cx - sw / 2, sy, sw, c, 0, 0, w, h);
  return true;
}

export default function Welcome({ items, active }: { items: readonly ShopItem[]; active: boolean }) {
  const root = useRef<HTMLElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const [i, setI] = useState(0);
  const [live, setLive] = useState(false);
  const p = items[i];

  useEffect(() => {
    if (!active) return;
    const el = cv.current!;
    const x = el.getContext("2d")!;
    // the dissolve draws each product straight onto the stage, faded, at its full size throughout
    const fade = (id: string, w: number, h: number, half: number, alpha: number) => {
      if (alpha <= 0.001) return;
      x.globalAlpha = alpha;
      drawProduct(x, id, w, h, half);
      x.globalAlpha = 1;
    };
    const ease = (k: number) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;

    let cur = i;
    let next = -1;
    let curHalf = halfOf(circle.seg);
    let nextHalf = 0;
    let morphAt = 0;
    let since = performance.now();
    let onScreen = true;
    let raf = 0;
    let prevNow = 0;

    // the welcome page sets the angle itself, from the clock, rather than leaving each viewer's own
    // turntable to it: viewers render at their own rates, so their turntables drift apart. While a
    // product is shown here its turntable is held still and it is placed at the shared angle every frame.
    const ctr = (k: number) => controlsFor(srcCanvas(items[k].id));
    const pace = (k: number, on: boolean) => {
      const c = ctr(k);
      if (c) c.autoRotateSpeed = on ? 0 : 1.4;
    };
    const place = (k: number) => {
      const c = ctr(k);
      if (c) setAzimuth(c, circle.angle);
    };
    // the stage blows a product up well past its shop-card size, so the products on show render their
    // canvases at a higher resolution (data-hires, read by the renderer; see lib/scenes/studio.js)
    // (checked every frame, not only when the products on show change: a viewer's canvas may not exist yet when its
    // product first comes on, and on phones a viewer only draws while it is marked, see lib/scenes/studio.js)
    const sharpen = (ids: string[]) => {
      items.forEach((it) => {
        const c = srcCanvas(it.id);
        const on = ids.includes(it.id);
        if (!c || on === "hires" in c.dataset) return;
        if (on) c.dataset.hires = "2";
        else delete c.dataset.hires;
        // each scene sizes its canvas when its view resizes, so nudge the view by a pixel and back
        const v = c.parentElement;
        if (!v) return;
        v.style.width = `${v.clientWidth - 1}px`;
        requestAnimationFrame(() => (v.style.width = ""));
      });
    };
    const start = (k: number) => {
      cur = k;
      since = performance.now();
      if (onScreen && !still) pace(k, true);
    };

    // only hold the turntable while the welcome page is in view, so the shop card below turns on its own again
    const io = new IntersectionObserver(([e]) => {
      onScreen = e.isIntersecting;
      pace(cur, onScreen && !still);
      if (next >= 0) pace(next, onScreen && !still);
    });
    io.observe(root.current!);

    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      const dt = prevNow ? Math.min(now - prevNow, 50) : 1000 / 60;
      prevNow = now;
      if (!onScreen) return sharpen([]);
      // the next product is marked a little before it comes on, so a phone's viewer has its context back by then
      const soon = !still && circle.seg - circle.angle >= SWAP_AT * 0.7;
      sharpen(next >= 0 ? [items[cur].id, items[next].id] : soon ? [items[cur].id, items[(cur + 1) % items.length].id] : [items[cur].id]);
      if (!still) {
        // round the circle (the same way the shop turntables go), and every product on it
        circle.angle -= (2 * Math.PI * dt) / TURN_MS;
        pace(cur, true);
        place(cur);
        if (next >= 0) {
          pace(next, true);
          place(next);
        }
      }
      const box = el.getBoundingClientRect();
      const dpr = Math.min(devicePixelRatio, 2);
      const w = Math.round(box.width * dpr);
      const h = Math.round(box.height * dpr);
      if (!w || !h) return;
      if (el.width !== w) el.width = w;
      if (el.height !== h) el.height = h;

      // each product shows for half of the circle, counted from the angle it came in at,
      // so the next one comes in exactly where the last left off: 0–180°, then 180–360°, and so on
      const done = still ? now - since > STILL_MS : circle.seg - circle.angle >= SWAP_AT;
      if (next < 0 && done) {
        next = (cur + 1) % items.length;
        morphAt = now;
        circle.seg = circle.angle;
        nextHalf = halfOf(circle.seg);
        if (!still) {
          pace(next, true);
          place(next);
        }
        setI(next);
      }

      x.clearRect(0, 0, w, h);
      if (next < 0) {
        if (drawProduct(x, items[cur].id, w, h, curHalf)) setLive(true);
        return;
      }

      // dissolve: an even crossfade, neither product changing size, so neither ever pops
      const t = still ? 1 : Math.min(1, (now - morphAt) / MORPH_MS);
      const k = ease(t);
      const mix = k * k * (3 - 2 * k);
      fade(items[cur].id, w, h, curHalf, 1 - mix);
      fade(items[next].id, w, h, nextHalf, mix);
      if (t === 1) {
        pace(cur, false);
        const k2 = next;
        next = -1;
        curHalf = nextHalf;
        start(k2);
      }
    };
    start(cur);
    raf = requestAnimationFrame(tick);
    return () => {
      cancelAnimationFrame(raf);
      io.disconnect();
      sharpen([]);
      pace(cur, false);
      if (next >= 0) pace(next, false);
    };
    // the loop owns the index once running; restarting it on every swap would reset the turn
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [active, items]);

  // The fixed site header stays on top, and the turning product runs on up behind its logo and line, cut off
  // only by the edge of the screen; everything else still goes under the header's paper. The header's own
  // paper is cleared on the home page and drawn instead by .wl-paper, a fixed strip just under the product:
  // header (logo, line) above the product, the product above the paper, the paper above all the rest.
  useEffect(() => {
    if (!active) return;
    const html = document.documentElement;
    html.toggleAttribute("data-wl", true);
    return () => html.removeAttribute("data-wl");
  }, [active]);

  // The product fades out as it scrolls up off the screen, timed to the shop's category bar: it starts to fade
  // as the product's square reaches the top of the screen and is fully gone at the moment the bar starts to
  // drop out of the header (the shop's top a bar's height plus DROP_LEAD below the header; see Shop). Measured on each
  // scroll frame from the live layout, so it holds at any screen size; scrolling back down brings it back.
  useEffect(() => {
    if (!active) return;
    const html = document.documentElement;
    const sec = root.current;
    const tag = sec?.querySelector<HTMLElement>(".wl-tag");
    const down = sec?.querySelector<HTMLElement>(".wl-down");
    const shop = document.querySelector<HTMLElement>("#p-shop .shop");
    if (!sec || !tag || !down || !shop) return;
    let raf = 0;
    const set = () => {
      raf = 0;
      const cs = getComputedStyle(html);
      const nav = parseFloat(cs.getPropertyValue("--nav")) || 0;
      const bar = parseFloat(cs.getPropertyValue("--bar-h")) || 0;
      // both edges move up together as the page scrolls: the fade runs over the scroll from the square's top
      // reaching the top of the screen to the shop's top reaching the bar's drop point
      const top = tag.getBoundingClientRect().top;
      const span = shop.getBoundingClientRect().top - nav - bar - DROP_LEAD - top;
      const kk = span > 0 ? Math.min(1, Math.max(0, -top / span)) : top < 0 ? 1 : 0;
      const o = 1 - kk * kk * (3 - 2 * kk);
      tag.style.opacity = o >= 0.999 ? "" : o.toFixed(3);
      tag.style.visibility = o <= 0.001 ? "hidden" : "";

      // the "Shop all objects" bar fades as soon as the page starts to scroll, and is gone by the time the
      // product reaches the top of the screen and starts its own fade
      const secTop = sec.getBoundingClientRect().top;
      const scrolled = nav - secTop;
      const run = nav + (top - secTop);
      const d = run > 0 ? Math.min(1, Math.max(0, scrolled / run)) : scrolled > 0 ? 1 : 0;
      const od = 1 - d * d * (3 - 2 * d);
      down.style.opacity = od >= 0.999 ? "" : od.toFixed(3);
      down.style.visibility = od <= 0.001 ? "hidden" : "";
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
      tag.style.opacity = tag.style.visibility = "";
      down.style.opacity = down.style.visibility = "";
    };
  }, [active]);

  const toShop = () => document.querySelector(".shop")?.scrollIntoView({ behavior: "smooth" });

  return (
    <section className="welcome" ref={root} aria-label="Welcome">
      <div className="wl-paper" aria-hidden="true" />
      <a className="wl-tag" href={`#${p.id}`} aria-label={`${p.label}, ${p.kind}. View`}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {!live && <img src={`/thumbs/${p.id}.webp`} alt="" width={640} height={640} />}
        <canvas ref={cv} aria-hidden="true" />
      </a>

      <button type="button" className="wl-down" onClick={toShop}>
        Shop all objects
      </button>
    </section>
  );
}
