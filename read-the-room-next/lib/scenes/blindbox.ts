// A product's shipping box for the "What's included" section, folded from its die cut
// (public/included/box-<id>.svg: the die cut with its dieline layer taken out).
// Every die cut is the same tuck box: four panels and a glue flap between two fold lines,
// with a flap above and below each panel. Every piece is a shape cut from the die cut's own
// coordinates (points, 72 to the inch), hinged on its fold line and folded shut; the print is
// mapped on by those coordinates. It turns slowly on a turntable; a drag turns it by hand.
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

// measured from each die cut's dieline and skin layers (see lib/included.ts)
export type BoxSpec = {
  print: string;                 // the die cut, dieline taken out
  vb: [number, number];          // its viewBox
  X: number[];                   // vertical folds: panel 0, 1, 2, 3 edges (the glue flap is left of X[0])
  Y: [number, number];           // horizontal folds: the body between them
  flap: [number, number];        // top and bottom flap depth
  inset: number;                 // flaps are this much narrower at the tip, each side
};

const S = 1 / 72;                                        // points to inches: one scene unit = 1"

type Pt = [number, number];

// One piece of board, cut to its outline and `t` thick: the printed face is the plane z = 0 (facing +z,
// out of the box), the plain inside face at z = -t, and the cut edges between them. Materials: printed, inside, edge.
function piece(pts: Pt[], hinge: Pt, mats: THREE.Material[], VB: { w: number; h: number }, t: number) {
  const shape = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2((x - hinge[0]) * S, -(y - hinge[1]) * S)));
  const src = new THREE.ExtrudeGeometry(shape, { depth: t, bevelEnabled: false });
  src.translate(0, 0, -t);
  const sp = src.attributes.position;
  // sort the triangles into the three faces by their normal, and map the print on by die cut coordinates
  const tris: number[][] = [[], [], []], a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3();
  for (let i = 0; i < sp.count; i += 3) {
    a.fromBufferAttribute(sp, i); b.fromBufferAttribute(sp, i + 1); c.fromBufferAttribute(sp, i + 2);
    const nz = b.sub(a).cross(c.sub(a)).normalize().z;
    tris[nz > 0.5 ? 0 : nz < -0.5 ? 1 : 2].push(i);
  }
  const pos: number[] = [], uv: number[] = [], geo = new THREE.BufferGeometry();
  let start = 0;
  tris.forEach((list, k) => {
    for (const i of list) for (let j = i; j < i + 3; j++) {
      const x = sp.getX(j), y = sp.getY(j);
      pos.push(x, y, sp.getZ(j));
      uv.push((x / S + hinge[0]) / VB.w, 1 - (-y / S + hinge[1]) / VB.h);
    }
    geo.addGroup(start, list.length * 3, k); start += list.length * 3;
  });
  src.dispose();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.computeVertexNormals();
  return new THREE.Mesh(geo, mats);
}

// ---------- the tape's print, after Packaging/tape.png ----------
// Yellow tape with a fine white grid, a ruler along one edge (inches, eighths), and the logo repeated
// along it: the R mark with the stacked "read the room" wordmark, once in blues and once in greys.
const TAPE_TILE = 12;                     // inches of tape before the print repeats
const PPI = 128;                          // texture pixels per inch
const TAPE_W = 2.4;                       // tape width, inches (narrower on a small box: the print scales with it)
function tapeTexture(renderer: THREE.WebGLRenderer) {
  const cv = document.createElement("canvas");
  cv.width = TAPE_TILE * PPI; cv.height = Math.round(TAPE_W * PPI);
  const ctx = cv.getContext("2d")!, w = cv.width, h = cv.height;
  const tex = new THREE.CanvasTexture(cv);
  tex.encoding = THREE.sRGBEncoding; tex.wrapS = THREE.RepeatWrapping; tex.anisotropy = renderer.capabilities.getMaxAnisotropy();

  const base = () => {
    ctx.fillStyle = "#f2bf3c"; ctx.fillRect(0, 0, w, h);
    ctx.strokeStyle = "rgba(255,255,255,.55)"; ctx.lineWidth = 2;
    const g = PPI * 0.3;
    for (let x = 0; x <= w; x += g) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, h); ctx.stroke(); }
    for (let y = h; y >= 0; y -= g) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke(); }
    // ruler along the bottom edge: eighths, quarters, halves, inches with numbers
    ctx.strokeStyle = "rgba(120,86,20,.75)"; ctx.fillStyle = "rgba(120,86,20,.8)"; ctx.lineWidth = 2;
    ctx.font = `600 ${Math.round(PPI * 0.13)}px "Helvetica Neue", Helvetica, Arial, sans-serif`; ctx.textAlign = "center";
    for (let i = 0; i <= TAPE_TILE * 8; i++) {
      const x = (i / 8) * PPI, len = i % 8 === 0 ? 0.32 : i % 4 === 0 ? 0.2 : i % 2 === 0 ? 0.14 : 0.09;
      ctx.beginPath(); ctx.moveTo(x, h); ctx.lineTo(x, h - len * PPI); ctx.stroke();
      if (i % 8 === 0 && i > 0 && i < TAPE_TILE * 8) ctx.fillText(String(i / 8), x, h - 0.42 * PPI);
    }
  };
  base(); tex.needsUpdate = true;

  // trim an image to its drawn area, optionally recoloured
  const load = (src: string) => new Promise<HTMLImageElement>((res) => { const i = new Image(); i.onload = () => res(i); i.src = src; });
  const trim = (img: HTMLImageElement, colour?: string) => {
    const n = 1000, t = document.createElement("canvas"); t.width = t.height = n;
    const c = t.getContext("2d")!; c.drawImage(img, 0, 0, n, n);
    const d = c.getImageData(0, 0, n, n).data; let x0 = n, y0 = n, x1 = 0, y1 = 0;
    for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (d[(y * n + x) * 4 + 3] > 8) {
      if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y;
    }
    if (colour) { c.globalCompositeOperation = "source-in"; c.fillStyle = colour; c.fillRect(0, 0, n, n); }
    return { c: t, x: x0, y: y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
  };
  Promise.all(["/included/logo-blue.svg", "/included/logo-grey.svg", "/included/wordmark.svg"].map(load)).then(([rb, rg, wm]) => {
    const sets = [[trim(rb), trim(wm, "#2f6aa3")], [trim(rg), trim(wm, "#333333")]];
    const top = 0.14 * PPI, bottom = h - 0.5 * PPI, tall = bottom - top;   // logos stay clear of the ruler
    sets.forEach(([r, m], k) => {
      let x = (k * TAPE_TILE / 2 + 0.6) * PPI;
      const rw = r.w * tall / r.h; ctx.drawImage(r.c, r.x, r.y, r.w, r.h, x, top, rw, tall);
      x += rw + 0.25 * PPI;
      const mw = m.w * tall / m.h; ctx.drawImage(m.c, m.x, m.y, m.w, m.h, x, top, mw, tall);
    });
    tex.needsUpdate = true;
  });
  return tex;
}

// interactive: false for the thumbnail (a turntable nothing can touch), true in the detail pop-up
// (drag to turn, scroll to zoom, command drag to move; the turntable stops at the first drag).
// Every product page has a box, and the shop keeps all the pages mounted, so a box only holds a
// WebGL context while its page is open: it is built when root shows and thrown away when it hides.
export function initBox(view: HTMLElement, root: HTMLElement, spec: BoxSpec, interactive = false) {
  let stop: (() => void) | null = null;
  const open = () => !root.hidden && !root.classList.contains("offstage");
  const check = () => {
    if (open() && !stop) stop = build(view, root, spec, interactive);
    else if (!open() && stop) { stop(); stop = null; }
  };
  const mo = new MutationObserver(check);
  mo.observe(root, { attributes: true, attributeFilter: ["hidden", "class"] });
  check();
  return () => { mo.disconnect(); stop?.(); stop = null; };
}

function build(view: HTMLElement, root: HTMLElement, spec: BoxSpec, interactive: boolean) {
  const VB = { w: spec.vb[0], h: spec.vb[1] }, X = spec.X, [Y0, Y1] = spec.Y, INSET = spec.inset;
  // the folded sleeve fills x 0..L, y -H..0, z -W..0
  const L = (X[1] - X[0]) * S, W = (X[2] - X[1]) * S, H = (Y1 - Y0) * S;
  // The board is solid: 1/16" (E-flute corrugated) on the bigger boxes, thinner on a small one, down to
  // 0.02" folding carton on the 1.25" gum and pod boxes. Overlapping flaps stack one board on another.
  const SC = Math.min(1, Math.min(W, H) / 3), BOARD = Math.max(0.02, 0.0625 * SC);
  // packing tape is about 3 mil (0.003") thick, film and adhesive; each layer of it is that thick too
  const TAPE_T = 0.003;
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.outputEncoding = THREE.sRGBEncoding;
  view.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(26, 1, 1, 1200);   // near and far follow the box's size (see size()): finer depth at the tape
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb8b8b8, 1.0));
  const sun = new THREE.DirectionalLight(0xffffff, 0.5); sun.position.set(-12, 30, 40); scene.add(sun);

  const canvas = document.createElement("canvas");
  const tpp = Math.min(8192 / VB.w, 4096 / VB.h, 4);       // texture pixels per point: sharp, but never a huge canvas
  canvas.width = Math.round(VB.w * tpp); canvas.height = Math.round(VB.h * tpp);
  const tex = new THREE.CanvasTexture(canvas);
  tex.encoding = THREE.sRGBEncoding; tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const img = new Image();
  img.onload = () => {
    const ctx = canvas.getContext("2d", { willReadFrequently: true })!;
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height); tex.needsUpdate = true;
    // the board's cut edges take the box's main colour: the commonest colour on the body panels
    const x0 = Math.round(X[0] * tpp), x1 = Math.round(X[4] * tpp), y0 = Math.round(Y0 * tpp), y1 = Math.round(Y1 * tpp);
    const d = ctx.getImageData(x0, y0, x1 - x0, y1 - y0).data, count = new Map<number, number>();
    let best = 0, top = 0;
    for (let i = 0; i < d.length; i += 4 * 7) {
      if (d[i + 3] < 250) continue;
      const k = ((d[i] >> 3) << 10) | ((d[i + 1] >> 3) << 5) | (d[i + 2] >> 3), n = (count.get(k) ?? 0) + 1;
      count.set(k, n); if (n > top) { top = n; best = i; }
    }
    if (top) (mats[2] as THREE.MeshLambertMaterial).color.setRGB(d[best] / 255, d[best + 1] / 255, d[best + 2] / 255).convertSRGBToLinear();
  };
  img.src = spec.print;
  const mats = [
    new THREE.MeshLambertMaterial({ map: tex }),            // the printed outside
    new THREE.MeshLambertMaterial({ color: 0xe6e6e6 }),     // the plain inside
    new THREE.MeshLambertMaterial({ color: 0xd2d0cc }),     // the cut edge of the board: set to the box's main colour once the print loads
  ];

  // fold the sleeve: each panel hangs off the previous one's right edge, turned 90 degrees
  // (the glue flap sits inside and is left out); then the end panels' dust flaps, then the two long flaps over them.
  // With the board solid, the pieces meet at the corners the way board does: at each vertical corner one
  // panel runs past and shows its cut edge, the next starts a board's thickness in (panel 0 runs past both
  // its corners); a dust flap's panel stops a board short of the fold so the flap's edge closes it, and the
  // front panel (its flap lies on top of the back panel's) reaches up a board to meet its flap.
  const box = new THREE.Group(), TP = BOARD / S;           // board thickness in die cut points
  let parent: THREE.Object3D = box, px = X[0];
  for (let i = 0; i < 4; i++) {
    const a = X[i], b = X[i + 1];
    const a1 = i > 0 ? a + TP : a, b1 = i === 3 ? b - TP : b;
    const g = new THREE.Group(); g.position.set((a - px) * S, 0, 0); parent.add(g);
    if (i > 0) g.rotation.y = Math.PI / 2;
    const out = i % 2 === 1 ? 0 : i === 0 ? 1 : 2;
    const e = (out - 1) * TP;                               // panel height past each fold: -1, 0 or +1 board
    g.add(piece([[a1, Y0 - e], [b1, Y0 - e], [b1, Y1 + e], [a1, Y1 + e]], [a, Y0], mats, VB, BOARD));
    for (const top of [true, false]) {
      const y = top ? Y0 : Y1, tip = top ? Y0 - spec.flap[0] : Y1 + spec.flap[1];
      const f = new THREE.Group(); g.add(f);
      f.position.y = -(y - Y0) * S + (top ? 1 : -1) * out * BOARD;
      f.rotation.x = (top ? -1 : 1) * Math.PI / 2;
      f.add(piece([[a1, y], [b1, y], [b - INSET, tip], [a + INSET, tip]], [a, y], mats, VB, BOARD));
    }
    parent = g; px = a;
  }
  // centre the sleeve on the turntable, sitting on the ground

  // ---------- tape: sealed the way a slotted box is, top and bottom ----------
  // The outer long flap (from the front panel, z = -W) ends one flap depth in; one run of tape covers
  // that seam along the whole length, and folds down over each end panel. The bottom is taped the same way.
  // 2.4" tape with 2" tabs on the blind's box; a smaller box gets narrower tape and shorter tabs.
  // The tape lies on the outer flaps (two boards up), and is TAPE_T thick.
  // On some boxes the two long flaps don't reach each other (the mailbox's leave a 2.3" gap down its
  // 59" top). Taped the way such a box is: the run is centred on the gap and wide enough to close it,
  // with half an inch of tape on the flap each side.
  const FL = spec.flap[0] * S, GAP = W - 2 * FL;
  const TW = Math.max(Math.min(TAPE_W, 0.4 * Math.min(W, L)), GAP > 0 ? GAP + 1 : 0), TAB = Math.min(2, 0.66 * H), K = TW / TAPE_W;
  const seam = GAP > 0 ? -W + FL + GAP / 2 : -W + Math.min(FL, W - TW / 2), topY = 2 * BOARD, botY = -H - 2 * BOARD;
  const tapeTex = tapeTexture(renderer);
  // Where strips cross (on a 3" end the top and bottom tabs overlap by about an inch), each strip is a
  // ply of its own: ply n lies on ply n - 1, one tape thickness further out, and is drawn with a matching
  // depth offset, so two strips never share a plane and can't flicker through each other. Any new strip gets the next ply.
  const PLY = TAPE_T;
  // matte, like the board: a glossy highlight swept across the tape as the box turned and read as a glitch
  const plyMat = (n: number) => new THREE.MeshLambertMaterial({
    map: tapeTex, side: THREE.FrontSide,   // a closed strip: only faces turned toward the eye draw, so an underside never prints over the ply below
    polygonOffset: true, polygonOffsetFactor: -n, polygonOffsetUnits: -4 * n,
  });
  // one run of tape: its underside starts at p and runs `len` inches along dir; `up` points away from the
  // board, and the strip is TAPE_T thick that way. u counts inches along the tape so the print continues.
  // flip: which edge of the print goes to -z. The top strip, seen from outside the box, needs it
  // turned over or the logo reads mirrored; the bottom strip is its reflection and reads right as it is.
  const run = (p: THREE.Vector3, dir: THREE.Vector3, up: THREE.Vector3, len: number, u0: number, flip: boolean, ply: number) => {
    const across = new THREE.Vector3(0, 0, 1).multiplyScalar(TW / 2), lift = up.clone().multiplyScalar(TAPE_T);
    const a = p.clone().sub(across), b = p.clone().add(across);
    const c = b.clone().addScaledVector(dir, len), d = a.clone().addScaledVector(dir, len);
    const [A, B, C, D] = [a, b, c, d].map((v) => v.clone().add(lift));
    const T = TAPE_TILE * K, va = flip ? 1 : 0, vb = 1 - va, u1 = u0 / T, u2 = (u0 + len) / T;
    // the printed top, the sticky underside, and the four cut edges, each a quad of two triangles
    const quads: [THREE.Vector3[], number[]][] = [
      [[A, B, C, D], [u1, va, u1, vb, u2, vb, u2, va]],
      [[a, d, c, b], [u1, va, u2, va, u2, vb, u1, vb]],
      [[a, A, D, d], [u1, va, u1, va, u2, va, u2, va]], [[b, c, C, B], [u1, vb, u2, vb, u2, vb, u1, vb]],
      [[a, b, B, A], [u1, va, u1, vb, u1, vb, u1, va]], [[d, D, C, c], [u2, va, u2, va, u2, vb, u2, vb]],
    ];
    // wind every face to point out of the strip
    const mid = [a, b, c, d, A, B, C, D].reduce((m, v) => m.add(v), new THREE.Vector3()).multiplyScalar(1 / 8);
    const pos: number[] = [], uv: number[] = [];
    for (const [q, t] of quads) {
      const n = q[1].clone().sub(q[0]).cross(q[2].clone().sub(q[0]));
      const centre = q.reduce((m, v) => m.add(v), new THREE.Vector3()).multiplyScalar(1 / 4);
      const order = n.dot(centre.sub(mid)) >= 0 ? [0, 1, 2, 0, 2, 3] : [0, 2, 1, 0, 3, 2];
      for (const k of order) { pos.push(q[k].x, q[k].y, q[k].z); uv.push(t[2 * k], t[2 * k + 1]); }
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
    geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, plyMat(ply)); m.renderOrder = ply;
    return m;
  };
  const tape = new THREE.Group();
  // the top is taped first (ply 1), the bottom over it (ply 2)
  for (const [y, sgn, ply] of [[topY, 1, 1], [botY, -1, 2]] as const) {
    const down = new THREE.Vector3(0, -sgn, 0), up = new THREE.Vector3(0, sgn, 0);
    const west = new THREE.Vector3(-1, 0, 0), east = new THREE.Vector3(1, 0, 0);
    // a tab lies on the end, under any ply already there; it runs up to the top of the run across, closing the corner
    const off = (ply - 1) * PLY, tab = TAB + 2 * BOARD + TAPE_T;
    // end tab on the x = 0 end, the run across, the end tab on the x = L end
    tape.add(run(new THREE.Vector3(-off, y - sgn * (TAB + 2 * BOARD), seam), up, west, tab, 0, sgn > 0, ply));
    tape.add(run(new THREE.Vector3(0, y, seam), east, up, L, TAB, sgn > 0, ply));
    tape.add(run(new THREE.Vector3(L + off, y + sgn * TAPE_T, seam), down, east, tab, TAB + L, sgn > 0, ply));
  }
  box.add(tape);
  box.position.set(-L / 2, H, W / 2);
  const turn = new THREE.Group(); turn.add(box); scene.add(turn);

  const ctr = new OrbitControls(cam, renderer.domElement);
  // like the product viewers: drag to turn, scroll to zoom, command (or ctrl / shift) drag to move
  ctr.enableDamping = true; ctr.enabled = interactive; ctr.enableZoom = interactive; ctr.enablePan = interactive;
  if (interactive) ctr.addEventListener("start", () => { ctr.autoRotate = false; });
  else renderer.domElement.style.pointerEvents = "none";
  ctr.autoRotate = !matchMedia("(prefers-reduced-motion: reduce)").matches; ctr.autoRotateSpeed = 1.2;
  ctr.target.set(0, H / 2, 0);
  // the printed room side faces -z; frame the box by its size (a long box can fill a wide view)
  const DIR = new THREE.Vector3(-0.5, 0.42, -0.76).normalize();
  const R = 0.5 * Math.hypot(L, W, H), LONG = Math.min(1.8, Math.max(1, L / Math.max(W, H) / 2));
  function size() {
    const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false);
    cam.aspect = w / h; cam.updateProjectionMatrix();
    // 1.15 x the radius for a long box like the blind's, more room for a squat one
    const d = (1.4 - 0.25 * (LONG - 1) / 0.8) * R / (Math.tan(cam.fov * Math.PI / 360) * Math.min(cam.aspect, LONG));
    cam.position.copy(DIR).multiplyScalar(d).add(ctr.target);
    ctr.minDistance = d * 0.25; ctr.maxDistance = d * 2.5;
    cam.near = d * 0.02; cam.far = d * 4; cam.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(size); ro.observe(view); size();

  let raf = 0;
  const loop = () => {
    raf = requestAnimationFrame(loop);
    if (root.hidden || root.classList.contains("offstage")) return;   // only while the product page is open
    ctr.update(); renderer.render(scene, cam);
  };
  raf = requestAnimationFrame(loop);
  return () => { cancelAnimationFrame(raf); ro.disconnect(); ctr.dispose(); renderer.dispose(); renderer.domElement.remove(); };
}
