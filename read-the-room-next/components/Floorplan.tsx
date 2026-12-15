// The floorplan page (the FLOORPLAN tab in the category bar).
// The plan is the FLOORPLAN artboard; each room has its own artboard (FLOORPLAN_ENTRY, _KITCHEN, ...) with the room
// outlined and its objects called out. Hovering a room zooms in on it and fades its artboard in over the plan.
// The artboards are drawn inline so their text takes the site's fonts.

import { useEffect, useRef, useState } from "react";

// the part of the artboard the page shows, in its units: the plan, centred, with room either side for the rooms' callouts
const VB = { x: 22, y: 113.2, w: 1094, h: 703.9 };
// the most a hovered room zooms in
const ZOOM = 1.5;

type Box = [number, number, number, number];
type Room = { id: string; label: string; dx: number; dy: number; zones: Box[]; notes: Box };
// all boxes are [x0, y0, x1, y1] in the plan artboard's units
// dx, dy: where the plan sits in the room's artboard relative to the plan artboard
// zones: the room's floor on the plan; notes: the room's product callouts
const ROOMS: Room[] = [
  { id: "entry", label: "Entry", dx: 51.67, dy: -19.19, zones: [[199.9, 132.7, 358.8, 552.8]], notes: [29, 228, 282, 484] },
  { id: "living", label: "Living room", dx: -69.28, dy: -6.96, zones: [[358.6, 227.2, 917.7, 498.1], [357.8, 497.9, 533.6, 540.4]], notes: [945, 268, 1108, 435] },
  { id: "objects", label: "Objects", dx: 49.15, dy: -8.77, zones: [[356.9, 540.4, 536.9, 792.8]], notes: [30, 563, 416, 786] },
  { id: "bedroom", label: "Bedroom", dx: -66.85, dy: -25.36, zones: [[544.8, 496.9, 920.4, 790.4]], notes: [952, 553, 1108, 747] },
  { id: "kitchen", label: "Kitchen", dx: 44.61, dy: -8.02, zones: [[199.9, 552.8, 356.9, 792.8]], notes: [30, 598, 313, 746] },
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

export default function Floorplan() {
  const stage = useRef<HTMLDivElement>(null);
  const [svgs, setSvgs] = useState<{ plan: string; rooms: Record<string, string> } | null>(null);
  const [on, setOn] = useState<string | null>(null);

  useEffect(() => {
    let live = true;
    const get = (f: string) => fetch(`/floorplan/${f}.svg`).then((r) => r.text());
    Promise.all([get("floorplan"), ...ROOMS.map((r) => get(r.id))]).then(([plan, ...rooms]) => {
      if (!live) return;
      setSvgs({
        plan: prep(plan, "fp-"),
        rooms: Object.fromEntries(ROOMS.map((r, i) => [r.id, prep(rooms[i], `fp${i}-`, r.dx, r.dy)])),
      });
    });
    return () => {
      live = false;
    };
  }, []);

  // which room is under the pointer, read off the plan as it is drawn (zoomed or not). Only a real move counts,
  // so the zoom sliding a different room under a still pointer doesn't switch rooms by itself
  const last = useRef<[number, number] | null>(null);
  const track = (e: React.PointerEvent) => {
    if (e.type === "pointermove" && last.current && Math.hypot(last.current[0] - e.clientX, last.current[1] - e.clientY) < 2) return;
    last.current = [e.clientX, e.clientY];
    const svg = stage.current?.querySelector<SVGSVGElement>(".fp-plan svg");
    const m = svg?.getScreenCTM();
    if (!svg || !m) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    const hit = ROOMS.find((r) => r.zones.some(([x0, y0, x1, y1]) => p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1));
    setOn(hit?.id ?? null);
  };

  // zoom about the room's centre, as far as its callouts still fit in the box. Scaling about a point inside the room
  // keeps whatever was under the pointer inside the room, so the hover holds steady
  let transform: string | undefined;
  const room = ROOMS.find((r) => r.id === on);
  const el = stage.current;
  if (room && el) {
    const W = el.clientWidth;
    const H = el.clientHeight;
    const k = Math.min(W / VB.w, H / VB.h);
    const px = (x: number) => (W - VB.w * k) / 2 + (x - VB.x) * k;
    const py = (y: number) => (H - VB.h * k) / 2 + (y - VB.y) * k;
    const [x0, y0, x1, y1] = frame(room).map((v, i) => (i % 2 ? py(v) : px(v)));
    const c = centre(room);
    const cx = px(c[0]);
    const cy = py(c[1]);
    const fit = (edge: number, at: number, far: number) => (Math.abs(far - at) < 1 ? Infinity : (edge - at) / (far - at));
    const s = Math.max(1, Math.min(ZOOM, fit(0, cx, x0), fit(W, cx, x1), fit(0, cy, y0), fit(H, cy, y1)));
    transform = `translate(${cx * (1 - s)}px, ${cy * (1 - s)}px) scale(${s})`;
  }

  return (
    <div className="floorplan" role="img" aria-label={room ? `Floorplan: ${room.label}` : "Floorplan"} onPointerMove={track} onPointerDown={track} onPointerLeave={() => setOn(null)}>
      <div className="fp-stage" ref={stage} data-zoom={on ? "" : undefined} style={{ transform }}>
        {svgs && (
          <>
            <div className="fp-plan" dangerouslySetInnerHTML={{ __html: svgs.plan }} />
            {ROOMS.map((r) => (
              <div key={r.id} className="fp-room" data-on={on === r.id ? "" : undefined} dangerouslySetInnerHTML={{ __html: svgs.rooms[r.id] }} />
            ))}
          </>
        )}
      </div>
    </div>
  );
}
