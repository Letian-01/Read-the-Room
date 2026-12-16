// The blind's shipping box for the "What's included" section, folded from its die cut
// (public/included/blind-box-print.svg: the die cut with its dieline layer taken out).
// Every piece is a shape cut from the die cut's own coordinates (points, 72 to the inch),
// hinged on its fold line and folded shut; the print is mapped on by those coordinates.
// It turns slowly on a turntable; a drag turns it by hand.
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";

const VB = { w: 7093.86, h: 1075.31 };                   // the die cut's viewBox
const X = [206.06, 3158.06, 3590.06, 6542.06, 6974.06];  // vertical folds: long, end, long, end panels
const Y0 = 429.65, Y1 = 645.65;                          // horizontal folds: the body is 216 pt (3") tall
const FLAP = 253.53, INSET = 7.78;                       // top and bottom flaps, slightly narrower at the tip
const S = 1 / 72;                                        // points to inches: one scene unit = 1"
const BOARD = 0.06;                                      // board thickness, so overlapping flaps stack

type Pt = [number, number];

function piece(pts: Pt[], hinge: Pt, front: THREE.Material, back: THREE.Material) {
  const shape = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2((x - hinge[0]) * S, -(y - hinge[1]) * S)));
  const geo = new THREE.ShapeGeometry(shape);
  const pos = geo.attributes.position, uv = geo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const dx = pos.getX(i) / S + hinge[0], dy = -pos.getY(i) / S + hinge[1];
    uv.setXY(i, dx / VB.w, 1 - dy / VB.h);
  }
  const g = new THREE.Group();
  g.add(new THREE.Mesh(geo, front), new THREE.Mesh(geo, back));
  return g;
}

// ---------- the tape's print, after Packaging/tape.png ----------
// Yellow tape with a fine white grid, a ruler along one edge (inches, eighths), and the logo repeated
// along it: the R mark with the stacked "read the room" wordmark, once in blues and once in greys.
const TAPE_TILE = 12;                     // inches of tape before the print repeats
const PPI = 128;                          // texture pixels per inch
const TAPE_W = 2.4;                       // tape width, inches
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
// (drag to turn, scroll to zoom, command drag to move; the turntable stops at the first drag)
export function initBlindBox(view: HTMLElement, root: HTMLElement, interactive = false) {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.outputEncoding = THREE.sRGBEncoding;
  view.prepend(renderer.domElement);
  const scene = new THREE.Scene();
  const cam = new THREE.PerspectiveCamera(26, 1, 1, 400);   // near plane well off: finer depth at the tape
  scene.add(new THREE.HemisphereLight(0xffffff, 0xb8b8b8, 1.0));
  const sun = new THREE.DirectionalLight(0xffffff, 0.5); sun.position.set(-12, 30, 40); scene.add(sun);

  const canvas = document.createElement("canvas");
  canvas.width = 8192; canvas.height = Math.round(8192 * VB.h / VB.w);
  const tex = new THREE.CanvasTexture(canvas);
  tex.encoding = THREE.sRGBEncoding; tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  const img = new Image();
  img.onload = () => { canvas.getContext("2d")!.drawImage(img, 0, 0, canvas.width, canvas.height); tex.needsUpdate = true; };
  img.src = "/included/blind-box-print.svg";
  const front = new THREE.MeshLambertMaterial({ map: tex, side: THREE.FrontSide });
  const back = new THREE.MeshLambertMaterial({ color: 0xe6e6e6, side: THREE.BackSide });

  // fold the sleeve: each panel hangs off the previous one's right edge, turned 90 degrees
  // (the glue flap sits inside and is left out); then the end panels' dust flaps, then the two long flaps over them
  const box = new THREE.Group();
  let parent: THREE.Object3D = box, px = X[0];
  for (let i = 0; i < 4; i++) {
    const a = X[i], b = X[i + 1];
    const g = new THREE.Group(); g.position.set((a - px) * S, 0, 0); parent.add(g);
    if (i > 0) g.rotation.y = Math.PI / 2;
    g.add(piece([[a, Y0], [b, Y0], [b, Y1], [a, Y1]], [a, Y0], front, back));
    const out = i % 2 === 1 ? 0 : i === 0 ? 1 : 2;
    for (const top of [true, false]) {
      const y = top ? Y0 : Y1, tip = top ? Y0 - FLAP : Y1 + FLAP;
      const f = new THREE.Group(); g.add(f);
      f.position.y = -(y - Y0) * S + (top ? 1 : -1) * out * BOARD;
      f.rotation.x = (top ? -1 : 1) * Math.PI / 2;
      f.add(piece([[a, y], [b, y], [b - INSET, tip], [a + INSET, tip]], [a, y], front, back));
    }
    parent = g; px = a;
  }
  // the folded sleeve fills x 0..L, y -H..0, z -W..0; centre it on the turntable, sitting on the ground
  const L = (X[1] - X[0]) * S, W = (X[2] - X[1]) * S, H = (Y1 - Y0) * S;

  // ---------- tape: sealed the way a slotted box is, top and bottom ----------
  // The outer long flap (from the front panel, z = -W) ends 3.52" in; one run of tape covers that seam
  // along the whole 41", and folds 2" down over each end panel. The bottom is taped the same way.
  const TW = TAPE_W, TAB = 2, LIFT = 0.03;
  const seam = -W + FLAP * S, topY = 2 * BOARD + LIFT, botY = -H - 2 * BOARD - LIFT;
  const tapeTex = tapeTexture(renderer);
  // Where strips cross (on a 3" end the top and bottom tabs overlap by about an inch), each strip is a
  // ply of its own: ply n sits n x PLY off the board and is drawn with a matching depth offset, so two
  // strips never share a plane and can't flicker through each other. Any new strip gets the next ply.
  const PLY = 0.04;
  // matte, like the board: a glossy highlight swept across the tape as the box turned and read as a glitch
  const plyMat = (n: number) => new THREE.MeshLambertMaterial({
    map: tapeTex, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -n, polygonOffsetUnits: -4 * n,
  });
  // one flat run of tape: starts at p, runs `len` inches along dir; u counts inches along the tape so the print continues
  // flip: which edge of the print goes to -z. The top strip, seen from outside the box, needs it
  // turned over or the logo reads mirrored; the bottom strip is its reflection and reads right as it is.
  const run = (p: THREE.Vector3, dir: THREE.Vector3, len: number, u0: number, flip: boolean, ply: number) => {
    const across = new THREE.Vector3(0, 0, 1).multiplyScalar(TW / 2);
    const a = p.clone().sub(across), b = p.clone().add(across);
    const c = b.clone().addScaledVector(dir, len), d = a.clone().addScaledVector(dir, len);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.Float32BufferAttribute([a, b, c, a, c, d].flatMap((v) => [v.x, v.y, v.z]), 3));
    const T = TAPE_TILE;
    const va = flip ? 1 : 0, vb = 1 - va;
    geo.setAttribute("uv", new THREE.Float32BufferAttribute([u0 / T, va, u0 / T, vb, (u0 + len) / T, vb, u0 / T, va, (u0 + len) / T, vb, (u0 + len) / T, va], 2));
    geo.computeVertexNormals();
    const m = new THREE.Mesh(geo, plyMat(ply)); m.renderOrder = ply;
    return m;
  };
  const tape = new THREE.Group();
  // the top is taped first (ply 1), the bottom over it (ply 2)
  for (const [y, sgn, ply] of [[topY, 1, 1], [botY, -1, 2]] as const) {
    const down = new THREE.Vector3(0, -sgn, 0), up = new THREE.Vector3(0, sgn, 0);
    // end tab on the x = 0 end, the run across, the end tab on the x = L end
    tape.add(run(new THREE.Vector3(-ply * PLY, y - sgn * (TAB + 2 * BOARD), seam), up, TAB + 2 * BOARD, 0, sgn > 0, ply));
    tape.add(run(new THREE.Vector3(0, y, seam), new THREE.Vector3(1, 0, 0), L, TAB, sgn > 0, ply));
    tape.add(run(new THREE.Vector3(L + ply * PLY, y, seam), down, TAB + 2 * BOARD, TAB + L, sgn > 0, ply));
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
  // the printed BEDROOM side faces -z; frame the 41" box to the panel's shape
  const DIR = new THREE.Vector3(-0.5, 0.42, -0.76).normalize();
  function size() {
    const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false);
    cam.aspect = w / h; cam.updateProjectionMatrix();
    const d = 24 / (Math.tan(cam.fov * Math.PI / 360) * Math.min(cam.aspect, 1.8));
    cam.position.copy(DIR).multiplyScalar(d).add(ctr.target);
    ctr.minDistance = d * 0.25; ctr.maxDistance = d * 2.5;
  }
  const ro = new ResizeObserver(size); ro.observe(view); size();

  let raf = 0;
  const loop = () => {
    raf = requestAnimationFrame(loop);
    if (root.hidden || root.classList.contains("offstage")) return;   // only while the blind page is open
    ctr.update(); renderer.render(scene, cam);
  };
  raf = requestAnimationFrame(loop);
  return () => { cancelAnimationFrame(raf); ro.disconnect(); ctr.dispose(); renderer.dispose(); renderer.domElement.remove(); };
}
