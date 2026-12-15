// The site footer, at the foot of every page: half a screen tall, drawn like one of the product tags
// (a coloured ground on a square grid, a title block of MATL / ROOM / DIM / NO. cells).
// Animation: once it is in view, each time the R's door opens the letters turn to the other colours one by one
// (each slides out to the left and slides back into its place in the new colour) and hold them, and the products run past underneath on their tag colours.
// With reduced motion everything simply shows, still.

import { useEffect, useRef, type MouseEvent } from "react";
import "./footer.css";

type Item = { id: string; no: string; label: string; kind: string };

// The logo, path for path from the user's own SVGs (logo-svg folder, each on a 2000x2000 artboard): the blue R
// (logo_logo-blue.svg: the R, its light door panel and the off-white window grid over it) and the blue wordmark
// (logo_blues.svg: "read" and "room" light, "the" dark). Both artboards share one coordinate space, so they're set
// side by side the way Logo.tsx sets them: the wordmark scaled so its cap height to baseline matches the R.
// Each letter keeps its own <g> so footer.css can rise, set and wave them one by one. The R's inside is a door: the
// panel and its grid swing open on the stem, and each time it opens the logo turns to its other colours (blue / grey).
export const R_OUTER =
  "M1392.26,1213.81c-5.5-15.45-8.63-31.7-8.67-48.09q0-.19,0-.38c0-12.46,1.47-24.56,4.29-36.16,0,0-.02-.02,0-.04,2.49-10.3,5.99-20.2,10.43-29.57.04-.08,82.95-166.2,82.95-166.2l55.68-111.24c24.83-49.62,38.3-104.26,38.44-159.74q0-.59,0-1.18c0-48.9-7.98-95.92-22.69-139.86-.12-.35-.23-.71-.35-1.06-57.86-171.46-218.37-295.63-408.45-299.4-2.96-.08-737.02-.1-737.02-.1v299.5h.8v1258.92h299.49V520.29h382.3q9.55,0,18.96,1.06c45.29,5.08,87.11,28.2,114.54,65.18,26.73,36.05,42.54,80.69,42.54,129.03,0,30.47-6.29,59.44-17.63,85.73q-4.94,11.53-11.16,22.31l-64.39,128.64s-73.54,146.93-73.97,147.91c-9.27,19.81-14.44,41.89-14.44,65.19,0,17.59,2.93,34.48,8.37,50.22l201.06,562.34h299.5L1392.26,1213.81ZM1166.43,1200.06c-20.99,0-38-17.02-38-38.01s17.01-38.01,38-38.01,38.01,17.02,38.01,38.01S1187.43,1200.06,1166.43,1200.06Z";
export const R_PANEL =
  "M1083.91,1165.34c0-23.3,5.17-45.38,14.44-65.19.43-.98,73.97-147.91,73.97-147.91l64.39-128.64q6.2-10.79,11.16-22.31c11.34-26.29,17.63-55.26,17.63-85.73,0-48.34-15.81-92.98-42.54-129.03-27.43-36.98-69.25-60.1-114.54-65.18h-401.26v1256.55h586.18l-201.06-562.34C1086.84,1199.82,1083.91,1182.93,1083.91,1165.34Z";
export const R_GRID =
  "M1203.01,1525.27h-117.91v-248.68h29l-.94-2.63h-28.06v-89.32q-1.18-9.48-1.19-19.3c0-6.49.42-12.88,1.19-19.16v-120.89h50.67q.66-1.32,1.32-2.64h-51.99v-248.67h172.42c.24-.88.49-1.76.72-2.64h-173.14v-249.99h-2.63v249.99h-248.67v-249.99h-2.64v249.99h-124v2.64h124v248.67h-124v2.64h124v248.67h-124v2.63h124v248.68h-124v2.63h124v250h2.64v-250h248.67v250h2.63v-250h118.85L1203.01,1525.27ZM1082.47,1525.27h-248.67v-248.68h248.67V1525.27ZM1082.47,1273.96h-248.67v-248.67h248.67V1273.96ZM1082.47,1022.65h-248.67v-248.67h248.67V1022.65Z";
// in reading order: r e a d, t h e, r o o m (footer.css colours the 5th to 7th dark)
const LETTERS = [
  "M558.31,625.93c-8.75,4.25-16.36,10.36-22.92,18.14v-22.68h-70.18v264.5h71.62v-138.46q0-17.18,5.97-29.12t18.13-17.9,29.84-5.97h17.19v-76.38h-12.41Q574.53,618.06,558.31,625.93Z",
  "M751.41,610.55q-35.71.22-68.37,19.07-32.26,18.62-49.82,50.26t-17.16,68.62,19.25,69.65q19.11,33.08,50.69,51.5,31.59,18.43,68.45,17.82,36.86-.61,70.77-20.19,32.65-18.85,50.88-48.4,18.22-29.53,19.49-65.55l-64.73-2.32q-.68,20.8-9.97,37.18-9.28,16.39-26.23,26.17-18.2,10.5-36.85,9.7-18.66-.81-34.94-11.81-8.03-5.43-14.83-12.93l169.67-97.96q-3.12-9.23-9.56-20.4-19.1-33.07-50.07-51.85Q787.11,610.33,751.41,610.55ZM689.33,707.85q8.14-15.98,24.68-25.54,16.12-9.31,33.8-8.77,17.69.54,31.81,9.75c5.07,3.29,9.36,7.35,13.01,12.06l-107.31,61.95c-1.2-4.64-2.13-9.3-2.52-13.98Q681.2,723.85,689.33,707.85Z",
  "M1115.9,635.12c-6.65-4.73-13.84-8.73-21.73-11.81q-20.76-8.12-44.16-8.12-37.24,0-68.51,18.38t-49.89,50.13-18.62,69.94,18.62,69.95,49.89,50.12,68.51,18.39q23.39,0,44.16-8.12c7.89-3.08,15.08-7.08,21.73-11.81v13.72h71.13v-264.5h-71.13V635.12ZM1085.34,812.61q-14.8,8.83-32.94,8.83-18.15,0-32.94-8.83-14.8-8.83-23.4-24.59-8.59-15.75-8.59-34.38,0-18.61,8.59-34.37,8.59-15.76,23.4-24.59,14.79-8.83,32.94-8.83,18.14,0,32.94,8.83,14.79,8.84,23.4,24.59,8.59,15.75,8.59,34.37,0,18.62-8.59,34.38Q1100.14,803.78,1085.34,812.61Z",
  "M1407.34,635.12c-6.65-4.73-13.84-8.73-21.73-11.81q-20.76-8.12-44.16-8.12-37.24,0-68.51,18.38t-49.89,50.13-18.62,69.94,18.62,69.95,49.89,50.12,68.51,18.39q23.39,0,44.16-8.12c7.89-3.08,15.08-7.08,21.73-11.81v13.72h71.13v-343.75h-71.13V635.12ZM1376.78,812.61q-14.8,8.83-32.94,8.83-18.15,0-32.94-8.83-14.8-8.83-23.4-24.59-8.59-15.75-8.59-34.38,0-18.61,8.59-34.37,8.59-15.76,23.4-24.59,14.79-8.83,32.94-8.83,18.14,0,32.94,8.83,14.79,8.84,23.4,24.59,8.59,15.75,8.59,34.37,0,18.62-8.59,34.38Q1391.58,803.78,1376.78,812.61Z",
  "M451.96,838.35h-71.61v60.63h-46.79v62.55h46.79v128.42q0,33.91,20.29,53.71t55.62,19.82h51.09v-62.54h-34.86q-10.02,0-15.28-5.02-5.25-5.01-5.25-15.03v-119.36h55.39v-62.55h-55.39V838.35Z",
  "M729,905.67q-21.73-12.9-48.93-12.9-21.98,0-39.16,8.6c-7.77,3.89-14.39,9.08-20.05,15.39v-97.03h-69.7v343.75h71.61v-156.12q0-14.32,4.78-25.31t13.84-16.7,21.97-5.74q12.4,0,21.48,5.74,9.06,5.72,13.84,16.7,4.78,11,4.78,25.31v156.12h71.61v-169.49q0-28.64-12.17-52.04Q750.72,918.56,729,905.67Z",
  "M935.04,892.01q-35.7.23-68.37,19.07-32.26,18.63-49.82,50.27t-17.16,68.62,19.26,69.64q19.1,33.09,50.69,51.51,31.58,18.43,68.44,17.82,36.86-.61,70.77-20.19,32.66-18.85,50.89-48.4,18.22-29.53,19.49-65.56l-64.74-2.31q-.68,20.79-9.97,37.17-9.27,16.4-26.23,26.17-18.2,10.51-36.85,9.7-18.65-.8-34.93-11.81-8.03-5.42-14.83-12.93l169.67-97.96q-3.12-9.22-9.57-20.39-19.09-33.07-50.06-51.86Q970.74,891.8,935.04,892.01ZM872.97,989.31q8.13-15.98,24.67-25.54,16.13-9.31,33.8-8.77,17.69.55,31.82,9.75c5.06,3.3,9.36,7.36,13.01,12.06l-107.31,61.96c-1.2-4.64-2.14-9.3-2.52-13.99Q864.84,1005.32,872.97,989.31Z",
  "M644.26,1190.68c-8.75,4.26-16.36,10.36-22.92,18.14v-22.67h-70.18v264.5h71.61v-138.46q0-17.18,5.97-29.12t18.14-17.91,29.84-5.96h17.19v-76.39h-12.41Q660.48,1182.81,644.26,1190.68Z",
  "M912.2,1198.32q-31.99-18.37-70.19-18.38t-70.18,18.38-50.61,50.13-18.62,69.95,18.62,69.95,50.61,50.12,70.18,18.39,70.19-18.39,50.61-50.12,18.61-69.95-18.61-69.95T912.2,1198.32ZM898.35,1352.77q-8.6,15.77-23.39,24.59-14.81,8.84-32.95,8.83-18.15,0-32.94-8.83-14.8-8.82-23.39-24.34-8.59-15.51-8.6-34.62,0-18.62,8.6-34.37,8.59-15.76,23.39-24.59,14.8-8.84,32.94-8.83,18.14,0,32.95,8.83,14.79,8.83,23.39,24.35,8.59,15.51,8.59,34.61Q906.94,1337.02,898.35,1352.77Z",
  "M1209.83,1198.32q-31.99-18.37-70.19-18.38t-70.18,18.38-50.61,50.13-18.62,69.95,18.62,69.95,50.61,50.12,70.18,18.39,70.19-18.39,50.61-50.12,18.61-69.95-18.61-69.95T1209.83,1198.32ZM1195.98,1352.77q-8.6,15.77-23.39,24.59-14.81,8.84-32.95,8.83-18.15,0-32.94-8.83-14.8-8.82-23.39-24.34-8.59-15.51-8.6-34.62,0-18.62,8.6-34.37,8.59-15.76,23.39-24.59,14.8-8.84,32.94-8.83,18.14,0,32.95,8.83,14.79,8.83,23.39,24.35,8.59,15.51,8.59,34.61Q1204.57,1337.02,1195.98,1352.77Z",
  "M1654.03,1228.16q-12.42-22.91-34.85-35.56t-50.61-12.66q-31.05,0-55.62,18.15c-6.41,4.73-11.91,10.01-16.54,15.81-5.61-7.22-12.18-13.46-19.75-18.68q-22.2-15.28-52.76-15.28-21,0-37.95,9.32c-7.5,4.11-13.88,9.34-19.34,15.48v-18.59h-68.75v264.5h70.18v-157.07q0-14.33,5.02-25.07,5.01-10.74,13.84-16.23,8.83-5.49,20.77-5.5,11.93,0,20.77,5.5,8.82,5.48,13.85,16.23,5.01,10.74,5.01,25.07v157.07h70.18v-157.07q0-14.33,4.77-25.07,4.78-10.74,13.85-16.23,9.07-5.49,20.53-5.5,12.41,0,21.25,5.5,8.82,5.48,13.6,16.23,4.77,10.74,4.78,25.07v157.07h70.18v-170.92Q1666.44,1251.08,1654.03,1228.16Z",
];
function FooterLogo() {
  const svg = useRef<SVGSVGElement>(null);
  // Each letter gets a clip of its own box, so when it slides out to the left (footer.css, ft-wipe) it goes out of
  // sight at its own left edge and comes back into its own place, rather than passing over its neighbour.
  useEffect(() => {
    const NS = "http://www.w3.org/2000/svg";
    const root = svg.current!;
    const defs = document.createElementNS(NS, "defs");
    root.querySelectorAll<SVGGElement>(":scope > g:nth-child(2) > g").forEach((g, i) => {
      const b = (g.firstElementChild as SVGPathElement).getBBox();
      const clip = document.createElementNS(NS, "clipPath");
      clip.id = `ft-letter-${i}`;
      const r = document.createElementNS(NS, "rect");
      // tight at the left edge, loose above and below and to the right
      r.setAttribute("x", String(b.x - 1));
      r.setAttribute("y", String(b.y - 100));
      r.setAttribute("width", String(b.width + 101));
      r.setAttribute("height", String(b.height + 200));
      clip.appendChild(r);
      defs.appendChild(clip);
      g.setAttribute("clip-path", `url(#${clip.id})`);
    });
    root.appendChild(defs); // last, so the logo's own groups keep their places for footer.css's :nth-child rules
    return () => {
      defs.remove();
      root.querySelectorAll(":scope > g:nth-child(2) > g").forEach((g) => g.removeAttribute("clip-path"));
    };
  }, []);
  return (
    <svg ref={svg} className="ft-mark" viewBox="406.87 220.79 3696.34 1569.08" role="img" aria-label="Read the Room">
      <g>
        <g>
          <path d={R_OUTER} style={{ fill: "var(--logo-dark)" }} />
          {/* the opening the door leaves; the door itself is DoorLeaf, laid over the logo */}
          <path className="ft-doorway" d={R_PANEL} />
        </g>
      </g>
      <g transform="matrix(1.72,0,0,1.72,1241.52,-711.92)">
        {LETTERS.map((d, i) => (
          <g key={i}>
            <path d={d} />
          </g>
        ))}
      </g>
    </svg>
  );
}

// The door (panel and window grid) in its own small svg, cropped to the panel and laid exactly over it in a box the size
// of the logo, so CSS can swing it in real 3D on the stem's hinge, opening out towards the viewer and in front of the R's
// frame (SVG shapes themselves can't take a 3D rotation). Only the door's own box turns, so the page never grows.
function DoorLeaf() {
  return (
    <div className="ft-doorbox" aria-hidden="true">
      <svg className="ft-door" viewBox="707.16 521.35 586.18 1256.55">
        <g>
          <path d={R_PANEL} style={{ fill: "var(--logo-light)" }} />
          <path d={R_GRID} style={{ fill: "var(--logo-grid)" }} />
        </g>
      </svg>
    </div>
  );
}

export default function Footer({ items }: { items: readonly Item[] }) {
  const root = useRef<HTMLElement>(null);

  // start the animation the first time the footer comes into view
  useEffect(() => {
    const el = root.current!;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        el.dataset.in = "";
        io.disconnect();
      },
      { threshold: 0.25 },
    );
    io.observe(el);
    // Keep the loops on one clock: the door's swing and each letter's colour change share the logo's colour cycle, so a
    // restart of any one of them (a re-render, a style reload) can't leave the door opening out of step with the colours.
    const LOOPS = new Set(["ft-tone", "ft-wipe", "ft-door"]);
    const sync = () => {
      const loops = el.getAnimations({ subtree: true }).filter(
        (a): a is CSSAnimation => a instanceof CSSAnimation && LOOPS.has(a.animationName) && a.startTime !== null,
      );
      const clock = loops.find((a) => a.effect && (a.effect as KeyframeEffect).target?.classList.contains("ft-logo"));
      if (clock) for (const a of loops) if (a.startTime !== clock.startTime) a.startTime = clock.startTime;
    };
    el.addEventListener("animationstart", sync);
    return () => {
      io.disconnect();
      el.removeEventListener("animationstart", sync);
    };
  }, []);

  const toTop = () => window.scrollTo({ top: 0, behavior: "smooth" });
  // "Shop all objects" goes to the shop. From a product page the #shop hash switches the tab and Products lands on the
  // shop; on the home page the tab doesn't change (and a repeat click fires no hashchange), so scroll there directly.
  const toShop = (e: MouseEvent<HTMLAnchorElement>) => {
    if (document.getElementById("p-shop")?.hidden !== false) return;
    const shop = document.querySelector<HTMLElement>("#p-shop .shop");
    if (!shop) return;
    e.preventDefault();
    if (window.location.hash !== "#shop") history.pushState(null, "", "#shop");
    const nav = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--nav")) || 0;
    window.scrollTo({ top: shop.getBoundingClientRect().top + window.scrollY - nav, behavior: "smooth" });
  };

  return (
    <footer className="ft" ref={root}>
      <div className="ft-in">
        <div className="ft-logo">
          <FooterLogo />
          <DoorLeaf />
        </div>

        <dl className="ft-block">
          <div>
            <dt>Matl</dt>
            <dd>Idioms</dd>
          </div>
          <div>
            <dt>Room</dt>
            <dd>Every room</dd>
          </div>
          <div>
            <dt>Dim</dt>
            <dd>Live 3D</dd>
          </div>
          <div>
            <dt>No.</dt>
            <dd>{items.length} objects</dd>
          </div>
        </dl>

        <div className="ft-base">
          <span>© {new Date().getFullYear()} Read the Room</span>
          <a href="#shop" onClick={toShop}>
            Shop all objects
          </a>
          <button type="button" onClick={toTop}>
            Back to top
          </button>
        </div>
      </div>
    </footer>
  );
}
