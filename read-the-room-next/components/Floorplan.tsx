// The floorplan page (the FLOORPLAN tab in the category bar).
// The plan is the FLOORPLAN artboard; each room has its own artboard (FLOORPLAN_ENTRY, _KITCHEN, ...) with the room
// outlined and its objects called out. Hovering a room zooms in to bring it to the centre, swaps in its artboard
// (the same plan, so nothing visibly changes but the outline) and slides its callouts out from the objects.
// The artboards are drawn inline so their text takes the site's fonts.

import { useEffect, useRef, useState } from "react";

// the plan's drawing in the artboard's units, cropped to the drawing so it sits centred in its box
const VB = { x: 152.35, y: 113.2, w: 794.77, h: 703.9 };
// the most a hovered room zooms in
const ZOOM = 2.4;
// the plan's left and right edges in the plan artboard; anything outside is a callout
const PLAN_X0 = 190;
const PLAN_X1 = 930;

type Box = [number, number, number, number];
type Room = { id: string; label: string; dx: number; dy: number; zones: Box[]; hot: Box; notes: Box };
// all boxes are [x0, y0, x1, y1] in the plan artboard's units
// dx, dy: where the plan sits in the room's artboard relative to the plan artboard
// zones: the room's floor on the plan; hot: where hovering opens the room, set in a little from its walls;
// notes: the room's product callouts
const ROOMS: Room[] = [
  { id: "entry", label: "Entry", dx: 51.67, dy: -19.19, zones: [[199.9, 132.7, 358.8, 552.8]], hot: [211, 149, 342, 531], notes: [29, 228, 282, 484] },
  { id: "living", label: "Living room", dx: -69.28, dy: -6.96, zones: [[358.6, 227.2, 917.7, 498.1], [357.8, 497.9, 533.6, 540.4]], hot: [374, 250, 898, 473], notes: [945, 268, 1108, 435] },
  { id: "objects", label: "Objects", dx: 49.15, dy: -8.77, zones: [[356.9, 540.4, 536.9, 792.8]], hot: [383, 568, 512, 766], notes: [30, 563, 416, 786] },
  { id: "bedroom", label: "Bedroom", dx: -66.85, dy: -25.36, zones: [[544.8, 496.9, 920.4, 790.4]], hot: [566, 531, 898, 766], notes: [952, 553, 1108, 747] },
  { id: "kitchen", label: "Kitchen", dx: 44.61, dy: -8.02, zones: [[204, 557, 352, 788]], hot: [211, 568, 332, 766], notes: [30, 598, 313, 746] },
];

// each artboard carries its own .cls-N styles: give every file its own prefix so they don't restyle each other,
// drop the ids they share, and frame it on the same part of the page as the plan
const prep = (t: string, pre: string, dx = 0, dy = 0) =>
  t
    .slice(t.indexOf("<svg"))
    .replace(/cls-/g, pre)
    .replace(/\s(id|data-name)="[^"]*"/g, "")
    .replace(/viewBox="[^"]*"/, `viewBox="${VB.x + dx} ${VB.y + dy} ${VB.w} ${VB.h}"`);

const centre = (r: Room) => {
  const xs = r.zones.flatMap((z) => [z[0], z[2]]);
  const ys = r.zones.flatMap((z) => [z[1], z[3]]);
  return [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2];
};

// the room and its callouts together, with a little air
const frame = (r: Room): Box => {
  const all = [...r.zones, r.notes];
  const m = 6;
  return [Math.min(...all.map((b) => b[0])) - m, Math.min(...all.map((b) => b[1])) - m, Math.max(...all.map((b) => b[2])) + m, Math.max(...all.map((b) => b[3])) + m];
};

const inside = (r: Room, p: { x: number; y: number }) => p.x >= r.hot[0] && p.x <= r.hot[2] && p.y >= r.hot[1] && p.y <= r.hot[3];

// Gather a room artboard's callouts so they can animate: the numbered circles and labels go into a group that
// slides out from the plan, and each leader line is drawn from its object out to its label.
function rig(svg: SVGSVGElement, r: Room) {
  if (svg.dataset.rigged) return;
  const m = svg.getScreenCTM();
  if (!m) return;
  svg.dataset.rigged = "";
  const inv = m.inverse();
  const x0 = PLAN_X0 + r.dx;
  const x1 = PLAN_X1 + r.dx;
  type Note = { el: Element; side: "l" | "r"; x: number; y: number; cx: number; inner?: Element };
  const notes: Note[] = [];
  svg.querySelectorAll("circle, text").forEach((el) => {
    if (el.tagName === "circle" && Math.abs(Number(el.getAttribute("r")) - 17) > 1) return;
    const b = el.getBoundingClientRect();
    const a = new DOMPoint(b.left, b.top).matrixTransform(inv);
    const c = new DOMPoint(b.right, b.bottom).matrixTransform(inv);
    const side = c.x < x0 ? "l" : a.x > x1 ? "r" : null;
    if (side) notes.push({ el, side, x: side === "l" ? x0 - c.x : a.x - x1, y: (a.y + c.y) / 2, cx: (a.x + c.x) / 2 });
  });
  // one callout per numbered circle, top to bottom; each label, number and code joins the circle level with it
  const circles = notes.filter((n) => n.el.tagName === "circle").sort((p, q) => p.y - q.y);
  const nearest = (side: string, y: number) =>
    circles.reduce((best, c, i) => (c.side === side && (best < 0 || Math.abs(c.y - y) < Math.abs(circles[best].y - y)) ? i : best), -1);
  // the callouts follow one another down the room; within one, the parts nearest the plan go first, outward to the circle
  // a callout's number sits inside its circle and moves with it
  const numbers = new Set<Note>();
  notes.forEach((n) => {
    if (n.el.tagName !== "text") return;
    const c = circles.find((c) => c.side === n.side && Math.hypot(c.cx - n.cx, c.y - n.y) < 14);
    if (c) {
      c.inner = n.el;
      numbers.add(n);
    }
  });
  const byCallout = new Map<number, Note[]>();
  notes.forEach((n) => {
    if (numbers.has(n)) return;
    const i = Math.max(0, nearest(n.side, n.y));
    byCallout.set(i, [...(byCallout.get(i) ?? []), n]);
  });
  byCallout.forEach((parts, i) => {
    parts
      .sort((p, q) => Math.round(p.x / 12) - Math.round(q.x / 12) || p.y - q.y)
      .forEach((n, j) => {
        const g = document.createElementNS("http://www.w3.org/2000/svg", "g");
        g.setAttribute("class", "fp-note");
        g.dataset.side = n.side;
        g.style.setProperty("--d", `${(i * 0.18 + j * 0.08).toFixed(2)}s`);
        svg.appendChild(g);
        g.appendChild(n.el);
        if (n.inner) g.appendChild(n.inner);
      });
  });
  svg.querySelectorAll("line").forEach((l) => {
    let [ax, ay, bx, by] = ["x1", "y1", "x2", "y2"].map((k) => Number(l.getAttribute(k)));
    if (Math.abs(ay - by) > 2 || Math.abs(ax - bx) < 30 || (Math.min(ax, bx) >= x0 && Math.max(ax, bx) <= x1)) return;
    // the line draws from its end point, so put the end on the object (the end nearer the middle of the plan)
    const mid = (x0 + x1) / 2;
    if (Math.abs(bx - mid) > Math.abs(ax - mid)) {
      [ax, ay, bx, by] = [bx, by, ax, ay];
      l.setAttribute("x1", String(ax));
      l.setAttribute("y1", String(ay));
      l.setAttribute("x2", String(bx));
      l.setAttribute("y2", String(by));
    }
    l.classList.add("fp-lead");
    const i = Math.max(0, nearest(bx < x0 || ax < x0 ? "l" : "r", ay));
    l.style.setProperty("--d", `${(i * 0.18).toFixed(2)}s`);
    l.style.setProperty("--len", String(Math.hypot(bx - ax, by - ay)));
  });
}

export default function Floorplan() {
  const box = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  // the markup is kept as {__html} objects made once, so re-rendering on hover never rewrites the drawings
  // (which would drop the callout rigging and the floor shapes the hover reads)
  const [svgs, setSvgs] = useState<{ plan: { __html: string }; rooms: Record<string, { __html: string }> } | null>(null);
  const [on, setOn] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    const get = (f: string) => fetch(`/floorplan/${f}.svg`).then((r) => r.text());
    Promise.all([get("floorplan"), ...ROOMS.map((r) => get(r.id))]).then(([plan, ...rooms]) => {
      if (!live) return;
      setSvgs({
        plan: { __html: prep(plan, "fp-") },
        rooms: Object.fromEntries(ROOMS.map((r, i) => [r.id, { __html: prep(rooms[i], `fp${i}-`, r.dx, r.dy) }])),
      });
    });
    return () => {
      live = false;
    };
  }, []);

  useEffect(() => {
    if (!svgs) return;
    stage.current?.querySelectorAll<SVGSVGElement>(".fp-room svg").forEach((svg, i) => rig(svg, ROOMS[i]));
  }, [svgs]);

  // The plan at rest, in the stage's pixels: k is its scale, ox/oy where its corner sits
  const rest = () => {
    const el = stage.current;
    if (!el) return null;
    const W = el.clientWidth;
    const H = el.clientHeight;
    const k = Math.min(W / VB.w, H / VB.h);
    return { W, H, k, ox: (W - VB.w * k) / 2, oy: (H - VB.h * k) / 2 };
  };

  // Rooms are picked by their hover areas as they sit at rest, which never move, so the pick is steady while the
  // zoom slides the drawing about. Off every area, an open room holds while the pointer is still on it as drawn;
  // letting go waits a moment, so crossing the gap between two rooms glides straight from one to the next.
  const leave = useRef(0);
  const pick = (id: string | null) => {
    window.clearTimeout(leave.current);
    if (id) setOn(id);
    else leave.current = window.setTimeout(() => setOn(null), 220);
  };
  useEffect(() => () => window.clearTimeout(leave.current), []);
  const track = (e: React.PointerEvent) => {
    const el = stage.current;
    const g = rest();
    if (!el || !g) return;
    // the stage's own box, untransformed: its offset in the floorplan box
    const left = (box.current?.getBoundingClientRect().left ?? 0) + el.offsetLeft;
    const top = (box.current?.getBoundingClientRect().top ?? 0) + el.offsetTop;
    const p0 = { x: VB.x + (e.clientX - left - g.ox) / g.k, y: VB.y + (e.clientY - top - g.oy) / g.k };
    const hit = ROOMS.find((r) => inside(r, p0));
    if (hit) return pick(hit.id);
    const cur = ROOMS.find((r) => r.id === on);
    const m = el.querySelector<SVGSVGElement>(".fp-plan svg")?.getScreenCTM();
    if (cur && m) {
      const pv = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
      if (cur.zones.some(([x0, y0, x1, y1]) => pv.x >= x0 && pv.x <= x1 && pv.y >= y0 && pv.y <= y1)) return pick(cur.id);
    }
    pick(null);
  };

  // bring the room to the centre of the box and zoom in as far as its callouts still fit around it
  let transform: string | undefined;
  const room = ROOMS.find((r) => r.id === on);
  const g = room ? rest() : null;
  if (room && g) {
    const { W, H, k, ox, oy } = g;
    const px = (x: number) => ox + (x - VB.x) * k;
    const py = (y: number) => oy + (y - VB.y) * k;
    const [x0, y0, x1, y1] = frame(room);
    const [cx, cy] = centre(room).map((v, i) => (i ? py(v) : px(v)));
    const reach = (half: number, d: number) => (d > 0.5 ? half / d : Infinity);
    const s = Math.max(1, Math.min(ZOOM, reach(W / 2, cx - px(x0)), reach(W / 2, px(x1) - cx), reach(H / 2, cy - py(y0)), reach(H / 2, py(y1) - cy)));
    transform = `translate(${W / 2 - s * cx}px, ${H / 2 - s * cy}px) scale(${s})`;
  }

  return (
    <div ref={box} className="floorplan" role="img" aria-label={room ? `Floorplan: ${room.label}` : "Floorplan"} onPointerMove={track} onPointerDown={track} onPointerLeave={() => pick(null)}>
      <div className="fp-stage" ref={stage} style={{ transform }}>
        {svgs && (
          <>
            <div className="fp-plan" dangerouslySetInnerHTML={svgs.plan} />
            {ROOMS.map((r) => (
              <div key={r.id} className="fp-room" data-on={on === r.id ? "" : undefined} dangerouslySetInnerHTML={svgs.rooms[r.id]} />
            ))}
          </>
        )}
      </div>
    </div>
  );
}
