// Decor Pods (RTR-OBJ-01, "Not for listening, just decoration."): a white rounded-square earphone case,
// 2in x 2in, after the product tag's drawing. Open the lid and two earbuds sit inside, stems down.
// Take them out and they come out on a cable: these are wired earphones, the whole length of it coiled
// up inside the case, and it all spills out onto the table in loose loops, a Y splitter and a plug at
// the end that is sealed shut, so it plugs into nothing. Not for listening, only to be worn.
// Units are inches. The case stands on the table at y = 0, centred on x = z = 0, its front facing +z.
import { matte } from './lowpoly';

export function initPods(T) {
const ROOT = document.getElementById('p-pods');
const view = document.getElementById('pods-view');

// ---------- dimensions ----------
const W = 2, D = .95, H = 2;                 // the case
const YS = 1.42;                             // the seam between body and lid
const RC = .42, RB = .38, RT = .28, WALL = .07;   // plan corner radius, bottom and top roundings, wall
const TRAY = YS - .14;                       // the floor the buds stand in
const CR = .042;                             // the cable's radius
const BUD_X = .48, BUD_Y = YS + .12;         // each bud's head centre, in the case
const TIP = .86;                             // from the head's centre down the stem to where the cable leaves it

// ---------- materials (the studio layer gives each its physical twin by name, see studio.js) ----------
const WHITE = matte(T, 0xf8f8f6, { cell: 1/32, mid: 1.2, grad: .02 }, { name: 'PodWhite' });
const CABLE = matte(T, 0xf3f3f1, { cell: 1/32 }, { name: 'PodCable' });
const GRILLE = matte(T, 0x2c2c2c, { cell: 1/32 }, { name: 'PodGrille' });
const WELL = matte(T, 0xdedcd8, { cell: 1/32 }, { name: 'PodWell' });

// ---------- the case: a rounded-rectangle section swept up a profile ----------
// The section at each height is the case's plan, a rounded rectangle, drawn in from every side by `inset`.
const NC = 18;                               // points round each corner
function section(inset){
  const a = W/2 - inset, b = D/2 - inset, r = Math.max(.004, Math.min(RC - inset, b - .001)), out = [];
  const C = [[a - r, b - r, 0], [-(a - r), b - r, Math.PI/2], [-(a - r), -(b - r), Math.PI], [a - r, -(b - r), Math.PI*1.5]];
  for (const [cx, cz, a0] of C) for (let i = 0; i <= NC; i++){ const t = a0 + i/NC*Math.PI/2; out.push([cx + r*Math.cos(t), cz + r*Math.sin(t)]); }
  return out;
}
// profile: [inset, y] from one end to the other; caps: the ends closed flat, with the way each should face
function sweep(profile, caps){
  const pos = [], idx = [], n = 4*(NC + 1);
  profile.forEach(([inset, y])=>section(inset).forEach(([x, z])=>pos.push(x, y, z)));
  for (let j = 0; j < profile.length - 1; j++) for (let i = 0; i < n; i++){
    const a = j*n + i, b = j*n + (i + 1)%n, c = a + n, d = b + n; idx.push(a, c, b, b, c, d); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  // the sides face out: a point on the outside wall (ring caps.check) should face away from the axis
  const p = new T.Vector3().fromBufferAttribute(g.attributes.position, n*caps.check + NC/2);
  const nm = new T.Vector3().fromBufferAttribute(g.attributes.normal, n*caps.check + NC/2);
  if (nm.dot(new T.Vector3(p.x, 0, p.z)) < 0) for (let i = 0; i < idx.length; i += 3){ const s = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = s; }
  // the caps: a fan from the ring's middle
  for (const [ring, up] of caps.ends){
    const y = profile[ring][1], c = pos.length/3; pos.push(0, y, 0);
    for (let i = 0; i < n; i++){ const a = ring*n + i, b = ring*n + (i + 1)%n;
      // a counter-clockwise turn round +y faces down; up caps wind the other way
      const ax = pos[a*3], az = pos[a*3 + 2], bx = pos[b*3], bz = pos[b*3 + 2];
      const ccw = ax*bz - az*bx > 0;          // the turn a -> b as seen from +y with z toward the viewer
      if (ccw === up) idx.push(c, b, a); else idx.push(c, a, b); }
  }
  g.deleteAttribute('normal'); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const arc = (n, f)=>Array.from({ length: n + 1 }, (_, i)=>f(i/n*Math.PI/2));
// the body: round under the bottom, straight up to the seam, over a thin rim and down inside to the tray
const bodyProfile = [
  ...arc(12, (a)=>[RB - RB*Math.sin(a), RB - RB*Math.cos(a)]),
  ...[.25, .5, .75, .97].map((k)=>[0, RB + k*(YS - RB)]),
  [0, YS - .004], [.012, YS], [WALL - .012, YS], [WALL, YS - .004],
  [WALL, YS - .06], [WALL + .01, TRAY + .005], [WALL + .03, TRAY],
];
const bodyGeo = sweep(bodyProfile, { check: 14, ends: [[0, false], [bodyProfile.length - 1, true]] });
// the lid: from its inside top, down the inside, over the rim and up the outside to its top
const LY = YS + .008, RI = RT - WALL;
const lidProfile = [
  ...arc(8, (a)=>[WALL + RI - RI*Math.sin(a), H - RT + RI*Math.cos(a)]),
  [WALL, (H - RT + LY)/2], [WALL, LY + .004], [WALL - .012, LY], [.012, LY], [0, LY + .004],
  [0, (H - RT + LY)/2],
  ...arc(10, (a)=>[RT - RT*Math.cos(a), H - RT + RT*Math.sin(a)]),
];
const lidGeo = sweep(lidProfile, { check: 14, ends: [[0, false], [lidProfile.length - 1, true]] });

// ---------- scene ----------
const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.outputEncoding = T.sRGBEncoding; renderer.setClearColor(new T.Color(0xffffff), 0);
view.prepend(renderer.domElement);
const scene = new T.Scene();
const cam = new T.PerspectiveCamera(30, 1, .1, 200);
const mesh = (geo, mat, name)=>{ const m = new T.Mesh(geo, mat); if (name) m.name = name; return m; };
const model = new T.Group(); model.name = 'DecorPods'; scene.add(model);
const caseG = new T.Group(); model.add(caseG);
const body = mesh(bodyGeo, WHITE, 'PodCase'); caseG.add(body);
// the lid turns on a hinge along the back of the seam
const HZ = -D/2 + .05;
const hinge = new T.Group(); hinge.position.set(0, YS, HZ); caseG.add(hinge);
const lid = mesh(lidGeo, WHITE, 'PodLid'); lid.position.set(0, -YS, -HZ); hinge.add(lid);
// a soft groove round the body just under the seam, where a thumb lifts the lid
{ const g = new T.TorusGeometry(.16, .022, 12, 48, Math.PI); const m = mesh(g, WELL, 'PodNotch');
  m.rotation.z = Math.PI; m.scale.set(1.6, .55, 1); m.position.set(0, YS - .005, D/2 - .012); caseG.add(m); }
// the wells in the tray the stems go down into
for (const s of [-1, 1]){ const w = mesh(new T.CircleGeometry(.1, 40), WELL, 'PodWell'); w.rotation.x = -Math.PI/2; w.position.set(s*BUD_X, TRAY + .002, 0); caseG.add(w); }

// ---------- the earbuds: a round head with a short nozzle and a fine grille, on a stem ----------
// Head centre at the origin, the stem down -y, the nozzle along +x for `s` = 1 (the left bud) or -x.
function makeBud(s){
  const g = new T.Group(); g.name = s > 0 ? 'BudLeft' : 'BudRight';
  const head = mesh(new T.SphereGeometry(1, 48, 32), WHITE, 'PodBud'); head.scale.set(.29, .27, .25); g.add(head);
  const noz = mesh(new T.CylinderGeometry(.105, .125, .13, 48), WHITE, 'PodBud'); noz.rotation.z = -s*Math.PI/2; noz.position.set(s*.27, .03, 0); g.add(noz);
  const lip = mesh(new T.TorusGeometry(.098, .012, 12, 48), WHITE, 'PodBud'); lip.rotation.y = Math.PI/2; lip.position.set(s*.335, .03, 0); g.add(lip);
  const gr = mesh(new T.CircleGeometry(.092, 48), GRILLE, 'PodGrille'); gr.rotation.y = s*Math.PI/2; gr.position.set(s*.334, .03, 0); g.add(gr);
  // a small vent on the back of the head
  const v = mesh(new T.CircleGeometry(.022, 24), GRILLE, 'PodGrille'); v.rotation.y = -s*Math.PI/2; v.position.set(-s*.287, .04, 0); g.add(v);
  const stem = mesh(new T.CylinderGeometry(.074, .066, .58, 40), WHITE, 'PodBud'); stem.position.y = -.47; g.add(stem);
  const end = mesh(new T.SphereGeometry(.066, 32, 16, 0, Math.PI*2, Math.PI/2, Math.PI/2), WHITE, 'PodBud'); end.position.y = -.76; g.add(end);
  const relief = mesh(new T.CylinderGeometry(.05, CR, .14, 32), CABLE, 'PodCable'); relief.position.y = -TIP + .07; g.add(relief);
  return g;
}
const buds = [makeBud(1), makeBud(-1)];       // [left, right]
buds.forEach((b)=>model.add(b));

// the splitter where the two leads join, and the plug at the cable's end, sealed: no pin, nothing to plug into
const splitter = new T.Group(); model.add(splitter);
{ const c = mesh(new T.CylinderGeometry(.07, .07, .26, 40), WHITE, 'PodBud'); splitter.add(c);
  for (const y of [-.13, .13]){ const e = mesh(new T.SphereGeometry(.07, 32, 16), WHITE, 'PodBud'); e.scale.y = .5; e.position.y = y; splitter.add(e); } }
const plug = new T.Group(); model.add(plug);
{ const relief = mesh(new T.CylinderGeometry(CR, .06, .18, 32), CABLE, 'PodCable'); relief.position.y = .09; plug.add(relief);
  const shell = mesh(new T.CylinderGeometry(.088, .088, .5, 40), WHITE, 'PodBud'); shell.position.y = .43; plug.add(shell);
  const cap = mesh(new T.SphereGeometry(.088, 40, 20, 0, Math.PI*2, 0, Math.PI/2), WHITE, 'PodBud'); cap.scale.y = .7; cap.position.y = .68; plug.add(cap); }

// ---------- the earbuds' two poses: standing in the case, and lying on the table ----------
const Y = new T.Vector3(0, 1, 0);
const inPose = buds.map((b, k)=>({ p: new T.Vector3(k ? BUD_X : -BUD_X, BUD_Y, 0), q: new T.Quaternion() }));
// on the table: on its side, nozzle up, the stem running off toward the splitter and dipping to the table
function lying(head, toward, s){
  const h = new T.Vector3(toward.x - head.x, 0, toward.z - head.z).normalize();
  const dip = Math.asin((.27 - .075)/TIP);
  const d = h.clone().multiplyScalar(Math.cos(dip)).addScaledVector(Y, -Math.sin(dip));   // the stem's direction
  const ly = d.clone().negate();                                       // local +y
  const lx = Y.clone().addScaledVector(d, -Y.dot(d)).normalize().multiplyScalar(s);   // the nozzle, up
  const lz = new T.Vector3().crossVectors(lx, ly);
  const q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(lx, ly, lz));
  return { p: new T.Vector3(head.x, .29, head.z), q };
}
const S_OUT = new T.Vector3(2.8, CR, 1.1);                             // the splitter, laid out
const PRE = S_OUT.clone().addScaledVector(new T.Vector3(.8, 0, .6), -.45);
const outPose = [lying(new T.Vector3(1.15, 0, 2.05), PRE, 1), lying(new T.Vector3(1.95, 0, 2.75), PRE, -1)];
const MAIN_DIR = new T.Vector3(.8, 0, .6);
const tipOf = (pose)=>new T.Vector3(0, -TIP, 0).applyQuaternion(pose.q).add(pose.p);
const dirOf = (pose)=>new T.Vector3(0, -1, 0).applyQuaternion(pose.q);

// ---------- the cable: three runs (left lead, right lead, main), each a list of points with two places ----------
const spaced = (pts, n)=>new T.CatmullRomCurve3(pts, false, 'centripetal').getSpacedPoints(n - 1);
const lenOf = (pts)=>{ let l = 0; for (let i = 1; i < pts.length; i++) l += pts[i].distanceTo(pts[i - 1]); return l; };
const V3 = (x, y, z)=>new T.Vector3(x, y, z);
// laid out: each lead from its bud's stem, bowing a little, to the splitter
const leadOut = outPose.map((pose, k)=>{
  const tip = tipOf(pose), d = dirOf(pose), a = tip.clone().addScaledVector(d, .35); a.y = CR;
  // each lead comes into the splitter along the main run's line, so the Y reads as one cable dividing
  const pre = S_OUT.clone().addScaledVector(MAIN_DIR, -.45).add(new T.Vector3(-.6, 0, .8).multiplyScalar(k ? .055 : -.055));
  const mid = a.clone().lerp(pre, .5); const side = new T.Vector3(-(pre.z - a.z), 0, pre.x - a.x).normalize().multiplyScalar(k ? .1 : -.1); mid.add(side);
  return spaced([tip, tip.clone().addScaledVector(d, .2), a, mid, pre, S_OUT.clone()], 70);
});
// the main run: loose overlapping loops across the table to the plug
const MAIN = [[3.4, 1.1], [4.2, 1.7], [5.4, 2.0], [6.6, 1.5], [7.1, .3], [6.7, -.9], [5.6, -1.6], [4.3, -1.5], [3.4, -.7], [3.3, .4],
  [4.0, 1.2], [5.2, 1.3], [6.1, .6], [6.2, -.4], [5.5, -1.0], [4.5, -.9], [4.0, -.2], [4.3, .5], [5.1, .55], [5.6, .1]];
const mainOut = spaced(MAIN.map(([x, z])=>V3(x - .6, CR, z)), 300);
// where the loops cross, the run laid later rides over the one under it
{ const all = [...leadOut[0], ...leadOut[1], ...mainOut], run = all.map((_, i)=>i < 70 ? 0 : i < 140 ? 1 : 2);
  const hgt = all.map((p)=>p.y);
  for (let i = 0; i < all.length; i++) for (let j = 0; j < i; j++){
    if (run[i] === run[j] && i - j < 12) continue;
    // the leads leave the buds side by side and meet at the splitter: those don't cross
    if (all[j].distanceTo(S_OUT) < .4 && all[i].distanceTo(S_OUT) < .4) continue;
    const dx = all[i].x - all[j].x, dz = all[i].z - all[j].z;
    if (dx*dx + dz*dz < (2.1*CR)**2) hgt[i] = Math.max(hgt[i], hgt[j] + 2*CR);
  }
  // ease each rise into a little ramp along its run
  const ramp = hgt.map((h, i)=>{ let m = h; for (let k = -10; k <= 10; k++){ const j = i + k; if (j < 0 || j >= all.length || run[j] !== run[i]) continue; m = Math.max(m, hgt[j] - Math.abs(k)*.016); } return m; });
  all.forEach((p, i)=>{ if (!(run[i] < 2 && i % 70 < 3)) p.y = Math.max(p.y, ramp[i]); });
}
// coiled inside the case: the leads drop from the stems to the splitter at the bottom, and the main run is
// wound round and round in a flat spiral behind it, as long as it is laid out
const S_IN = V3(0, .3, .05);
const leadIn = inPose.map((pose)=>{ const tip = tipOf(pose);
  return spaced([tip, tip.clone().add(V3(0, -.15, 0)), V3(tip.x*.7, .5, .2), V3(tip.x*.3, .3, .15), S_IN.clone()], 70); });
const mainIn = (()=>{
  const L = lenOf(mainOut), pts = [S_IN.clone()]; let l = 0, ph = -Math.PI/2, prev = S_IN.clone();
  const turns = L/3.6;
  while (l < L){ ph += .02; const k = (ph + Math.PI/2)/(Math.PI*2*turns);
    const p = V3(Math.cos(ph)*(.74 - .05*k), .72 + Math.sin(ph)*(.46 - .05*k), .3 - .6*Math.min(1, k));
    l += p.distanceTo(prev); prev = p; pts.push(p); }
  return spaced(pts, 300);
})();

// ---------- taking them out: every point travels out over the case and down to its place ----------
// The buds go first, then the leads, the splitter, and the main run behind them, the plug last.
const LEAD_L = lenOf(leadOut[0]), MAIN_L = lenOf(mainOut), ALL_L = LEAD_L + MAIN_L;
const RUNS = [
  { from: leadIn[0], to: leadOut[0], q: leadOut[0].map((_, i)=>i/69*LEAD_L/ALL_L), exit: V3(-BUD_X, H + .5, .1) },
  { from: leadIn[1], to: leadOut[1], q: leadOut[1].map((_, i)=>i/69*LEAD_L/ALL_L), exit: V3(BUD_X, H + .5, .1) },
  { from: mainIn, to: mainOut, q: mainOut.map((_, i)=>(LEAD_L + i/299*MAIN_L)/ALL_L), exit: V3(0, H + .5, .1) },
];
const SPREAD = 2.6, MOVE = 1.1, TOTAL = SPREAD + MOVE;
const ease = (k)=>k < .5 ? 2*k*k : 1 - ((-2*k + 2)**2)/2;
const _a = new T.Vector3(), _b = new T.Vector3(), _c = new T.Vector3();
// a cubic from where it sits in the case, up out of the opening, over and down to its place
function travel(from, to, exit, u, out){
  if (u <= 0) return out.copy(from);
  if (u >= 1) return out.copy(to);
  const p1 = exit, p2 = _c.copy(exit).lerp(to, .55); p2.y = Math.max(to.y, exit.y*.9);
  const k = ease(u), m = 1 - k;
  return out.copy(from).multiplyScalar(m*m*m).addScaledVector(p1, 3*m*m*k).addScaledVector(p2, 3*m*k*k).addScaledVector(to, k*k*k);
}
const uOf = (t, q)=>Math.min(1, Math.max(0, (t - q*SPREAD)/MOVE));

const tubes = RUNS.map(()=>{ const m = mesh(new T.BufferGeometry(), CABLE, 'PodCable'); model.add(m); return m; });
const cur = RUNS.map((r)=>r.from.map((p)=>p.clone()));
const _q = new T.Quaternion(), _p = new T.Vector3(), _d = new T.Vector3();
function place(t){
  // the buds
  buds.forEach((b, k)=>{ const u = uOf(t, 0);
    travel(inPose[k].p, outPose[k].p, RUNS[k].exit, u, b.position);
    b.quaternion.copy(inPose[k].q).slerp(outPose[k].q, ease(u)); });
  // the cable's points; each lead's first two follow its bud's stem
  RUNS.forEach((r, k)=>{
    const pts = cur[k];
    for (let i = 0; i < pts.length; i++) travel(r.from[i], r.to[i], r.exit, uOf(t, r.q[i]), pts[i]);
    if (k < 2){ b2tip(buds[k], pts[0], _d); pts[1].copy(pts[0]).addScaledVector(_d, .1); }
    const g = new T.TubeGeometry(new T.CatmullRomCurve3(pts, false, 'centripetal'), pts.length*2, CR, 14, false);
    tubes[k].geometry.dispose(); tubes[k].geometry = g;
  });
  // the splitter on the main run's first point, the plug on its last, each along the cable
  const m = cur[2];
  splitter.position.copy(m[0]); splitter.quaternion.setFromUnitVectors(Y, _d.subVectors(m[3], m[0]).normalize());
  plug.position.copy(m[m.length - 1]); plug.quaternion.setFromUnitVectors(Y, _d.subVectors(m[m.length - 1], m[m.length - 5]).normalize());
}
function b2tip(b, out, dir){ out.set(0, -TIP, 0).applyQuaternion(b.quaternion).add(b.position); dir.set(0, -1, 0).applyQuaternion(b.quaternion); }

// ---------- state: lid open or shut, earphones in or out ----------
let lidOpen = false, lidA = 0, lidV = 0;      // lid angle 0 (shut) to 1 (open), sprung
let out = false, outT = 0, placedT = -1, pending = null;
const LID_OPEN = 1.95;                        // radians, back past upright
function setLid(on){ lidOpen = on; press(openBtn, on); openBtn.textContent = on ? 'Close' : 'Open'; }
function setOut(on){
  if (on === out && !pending) return;
  // they can only come out of an open case
  if (!lidOpen){ setLid(true); pending = on; } else pending = null;
  out = on; press(outBtn, on); outBtn.textContent = on ? 'Put back' : 'Take out';
  go(current, true);
}

// ---------- camera views + controls ----------
const ctr = new T.OrbitControls(cam, renderer.domElement);
ctr.enableDamping = true; ctr.minDistance = 2.5; ctr.maxDistance = 40; ctr.autoRotateSpeed = 1.4;
// each view has a pose for the case alone, and one that takes in everything laid out on the table
const V = {
  hero:  { in: [[3.1, 3.7, 6.6], [0, 1.08, 0]],   out: [[.6, 8.8, 13], [2.6, .4, .6]] },
  front: { in: [[0, 1.4, 7.6], [0, 1.1, 0]],      out: [[2.7, 2.6, 14], [2.7, .5, .3]] },
  top:   { in: [[0, 8, 1.4], [0, 1, 0]],          out: [[2.7, 15.5, 2], [2.7, 0, .3]] },
  shop:  { in: [[3.1, 3.7, 6.6], [0, 1.08, 0]] },
};
let current = 'hero', tween = null;
function go(k, keep){ if (!keep) current = k; const [p, t] = V[current][out ? 'out' : 'in'] || V[current].in;
  tween = { p0: cam.position.clone(), t0: ctr.target.clone(), p: new T.Vector3(...p), t: new T.Vector3(...t), s: performance.now(), d: keep ? 1300 : 700 }; }
cam.position.set(...V.hero.in[0]); ctr.target.set(...V.hero.in[1]);

function size(){ const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false);
  cam.aspect = w/h; cam.fov = cam.aspect < 1.3 ? 2*Math.atan(Math.tan(12.5*Math.PI/180)*1.3/cam.aspect)*180/Math.PI : 25; cam.updateProjectionMatrix(); }
const ro = new ResizeObserver(size); ro.observe(view);
let spin = !matchMedia('(prefers-reduced-motion: reduce)').matches;
const sb = document.getElementById('pods-spin'); sb.setAttribute('aria-pressed', spin); ctr.autoRotate = spin;

let last = performance.now(), wasOff = false;
function loop(now){
  const dt = Math.min(.25, (now - last)/1000); last = now;
  if (ROOT.hidden){ requestAnimationFrame(loop); return; }
  if (tween){ const k = Math.min(1, (now - tween.s)/tween.d), e = ease(k);
    cam.position.lerpVectors(tween.p0, tween.p, e); ctr.target.lerpVectors(tween.t0, tween.t, e); if (k === 1) tween = null; }
  // the lid, on a spring that overshoots a little and settles
  const goal = lidOpen ? 1 : 0;
  for (let k = 0, n = Math.ceil(dt/.01); k < n; k++){ const h = dt/n;
    lidV += ((goal - lidA)*110 - lidV*13)*h; lidA += lidV*h;
    if (!lidOpen && lidA < 0){ lidA = 0; lidV = -lidV*.25; } }
  hinge.rotation.x = -lidA*LID_OPEN;
  // out of the case once the lid is up, back in the other way round
  const ready = lidA > .8;
  if (out && ready) outT = Math.min(TOTAL, outT + dt);
  if (!out) outT = Math.max(0, outT - dt*1.4);
  if (outT !== placedT){ place(outT); placedT = outT; }
  const off = !!view.closest('.prod.offstage');
  if (off !== wasOff){ wasOff = off; if (off){ tween = null; cam.position.set(...V.shop.in[0]); ctr.target.set(...V.shop.in[1]); } }
  ctr.update(); renderer.render(scene, cam); requestAnimationFrame(loop);
}
place(0); placedT = 0; size(); requestAnimationFrame(loop);
document.getElementById('pods-load')?.remove();

// ---------- buttons, and clicks on the model ----------
const press = (el, on)=>el.setAttribute('aria-pressed', on);
const openBtn = document.getElementById('pods-open'), outBtn = document.getElementById('pods-out');
openBtn.addEventListener('click', ()=>setLid(!lidOpen));
outBtn.addEventListener('click', ()=>setOut(!out));
ROOT.querySelectorAll('[data-v]').forEach(b=>b.addEventListener('click', ()=>{
  ROOT.querySelectorAll('[data-v]').forEach(x=>press(x, x === b)); go(b.dataset.v); }));
sb.addEventListener('click', ()=>{ spin = !spin; ctr.autoRotate = spin; press(sb, spin); });

const ray = new T.Raycaster(), ptr = new T.Vector2(); let downAt = null;
renderer.domElement.addEventListener('pointerdown', e=>{ downAt = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', e=>{
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5) return;
  const r = renderer.domElement.getBoundingClientRect(); ptr.set(((e.clientX - r.left)/r.width)*2 - 1, -((e.clientY - r.top)/r.height)*2 + 1);
  ray.setFromCamera(ptr, cam);
  const hit = ray.intersectObjects([caseG, ...buds, ...tubes, splitter, plug], true)[0]; if (!hit) return;
  const onCase = caseG.getObjectById(hit.object.id);
  // the earphones: out if they're in, back in if they're out; the case: open or shut it (or put them back first)
  if (!onCase || !lidOpen) { if (onCase) setLid(true); else setOut(!out); }
  else if (out) setOut(false);
  else setLid(false);
});

// back to the default state after every tab change (see RESET_EVENT in useThree), with no easing
window.addEventListener('rtr-reset', (e)=>{
  out = false; outT = 0; pending = null; press(outBtn, false); outBtn.textContent = 'Take out';
  setLid(false); lidA = 0; lidV = 0; hinge.rotation.x = 0; place(0); placedT = 0;
  current = 'hero'; if (tween) tween.s = -1e9;
  if (e.detail && e.detail.shop){ wasOff = true; tween = null; cam.position.set(...V.shop.in[0]); ctr.target.set(...V.shop.in[1]); }
});

// hooks for offline export
window.__pods = { scene, model, cam, ctr, renderer, go, V, setLid, setOut, place };
}
