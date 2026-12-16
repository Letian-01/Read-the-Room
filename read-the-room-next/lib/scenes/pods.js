// Decor Pods (RTR-OBJ-01, "Not for listening, just decoration."): a white rounded-square earphone case,
// 2in x 2in, after the product tag's drawing. Open the lid and two earbuds sit inside, stems down.
// Take them out and they come out on a cable: these are wired earphones, the whole length of it coiled
// up inside the case, and it all spills out onto the table in loose loops, laid out after the reference
// photo: the buds side by side at the top right, the right lead with its volume remote, the Y splitter
// at the bottom, and the long main run looping round to a flat-blade plug. Not for listening, only to be worn.
// Units are inches. The case stands on the table at y = 0, centred on x = z = 0, its front facing +z.
import { matte } from './lowpoly';
import { bustGeo, bustPoint, bustDist, BUST_S, BUST_END, BUST_BOTTOM } from './bust';

export function initPods(T) {
const ROOT = document.getElementById('p-pods');
const view = document.getElementById('pods-view');

// ---------- dimensions ----------
const W = 2, D = .95, H = 2;                 // the case
const YS = 1.42;                             // the seam between body and lid
const RC = .42, RB = .38, RT = .28, WALL = .07;   // plan corner radius, bottom and top roundings, wall
const TRAY = YS - .14;                       // the floor the buds stand in
const CR = .042;                             // the cable's radius
const BUD_X = .48, BUD_Y = TRAY + .19;         // each bud's head centre, in the case
const TIP = 1.12;                            // from the head's centre down the stem to where the cable leaves it
const NL = 110, NM = 420;                    // points along each lead, and along the main run

// ---------- materials (the studio layer gives each its physical twin by name, see studio.js) ----------
const WHITE = matte(T, 0xf8f8f6, { cell: 1/32, mid: 1.2, grad: .02 }, { name: 'PodWhite' });
const CABLE = matte(T, 0xf3f3f1, { cell: 1/32 }, { name: 'PodCable' });
const GRILLE = matte(T, 0x2c2c2c, { cell: 1/32 }, { name: 'PodGrille' });
const WELL = matte(T, 0xdedcd8, { cell: 1/32 }, { name: 'PodWell' });
const PIN = matte(T, 0xcfcfcc, { cell: 1/32 }, { name: 'PodPin' });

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
// the body: round under the bottom, straight up to the seam, over a thin rim and down inside, past the ledge
// the cradle rests on, into the cable well and round onto its floor
const LEDGE = TRAY - .05;                    // the cradle's underside
const bodyProfile = [
  ...arc(12, (a)=>[RB - RB*Math.sin(a), RB - RB*Math.cos(a)]),
  ...[.25, .5, .75, .97].map((k)=>[0, RB + k*(YS - RB)]),
  [0, YS - .004], [.012, YS], [WALL - .012, YS], [WALL, YS - .004],
  [WALL, YS - .06], [WALL, LEDGE + .002], [WALL + .035, LEDGE], [WALL + .035, LEDGE - .03], [WALL, LEDGE - .07],
  [WALL, RB + .05], ...arc(10, (a)=>[RB - (RB - WALL)*Math.cos(a), RB - (RB - WALL)*Math.sin(a)]),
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

// ---------- the earbuds, after the photo: a round head with a wide oval speaker face, a long stem ----------
// Head centre at the origin, the stem down -y, the speaker along +x for `s` = 1 (the left bud) or -x.
const V2 = (x, y)=>new T.Vector2(x, y);
const lathe = (pts, n = 48)=>new T.LatheGeometry(pts.map(([r, y])=>V2(r, y)), n);
// a small dark mark on the head's surface, facing out along `n`, stretched by (sx, sy)
function mark(g, n, r, sx, sy, spin){
  const m = mesh(new T.CircleGeometry(r, 24), GRILLE, 'PodGrille'); n = n.clone().normalize();
  m.position.set(n.x*.25*1.004, n.y*.27*1.004, n.z*.25*1.004);
  m.quaternion.setFromUnitVectors(new T.Vector3(0, 0, 1), n); m.rotateZ(spin || 0); m.scale.set(sx, sy, 1); g.add(m);
}
// the stem's profile [radius, y], bottom up: out of the head's underside, a long gentle taper, a fine seam
// near the foot, and a rounded end the cable leaves from
const STEM = [[.0001, -1.07], [.035, -1.068], [.058, -1.055], [.071, -1.02], [.074, -.955], [.07, -.946], [.07, -.934],
  [.076, -.925], [.078, -.78], [.082, -.56], [.09, -.4], [.1, -.32], [.115, -.26], [.135, -.2], [.155, -.14], [.0001, -.1]];
function makeBud(s){
  const g = new T.Group(); g.name = s > 0 ? 'BudLeft' : 'BudRight';
  const head = mesh(new T.SphereGeometry(1, 64, 40), WHITE, 'PodBud'); head.scale.set(.25, .27, .25); g.add(head);
  // the speaker: an oval face on the inner side, tipped a little up, with its dark mesh in the middle
  const sp = new T.Group(); sp.position.set(s*.125, .04, 0); sp.rotation.z = s*.28; g.add(sp);
  const face = mesh(new T.CylinderGeometry(.17, .2, .08, 64), WHITE, 'PodBud'); face.rotation.z = -s*Math.PI/2; face.scale.z = .84; face.position.x = s*.11; sp.add(face);
  const lip = mesh(new T.TorusGeometry(.16, .012, 12, 64), WHITE, 'PodBud'); lip.rotation.y = Math.PI/2; lip.scale.x = .84; lip.position.x = s*.138; sp.add(lip);
  const gr = mesh(new T.CircleGeometry(.1, 48), GRILLE, 'PodGrille'); gr.rotation.y = s*Math.PI/2; gr.scale.y = .7; gr.position.x = s*.1515; sp.add(gr);
  // the slit vent on the top of the head, and the pin-hole vent where it meets the stem
  mark(g, new T.Vector3(-s*.35, .62, .7), .024, 2.6, .55, s*.5);
  mark(g, new T.Vector3(s*.15, -.5, .85), .012, 1, 1);
  const stem = mesh(lathe(STEM), WHITE, 'PodBud'); g.add(stem);
  const relief = mesh(new T.CylinderGeometry(.036, CR, .06, 32), CABLE, 'PodCable'); relief.position.y = -TIP + .03; g.add(relief);
  return g;
}
const buds = [makeBud(1), makeBud(-1)];       // [left, right]
buds.forEach((b)=>model.add(b));

// a rounded-rectangle outline, w x h, corner r, centred
function rr(w, h, r){ const s = new T.Shape(), x = -w/2, y = -h/2;
  s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; }
// extruded up +y from y = 0, its thin side (the outline's h) along z
const slab = (w, h, r, len, bev)=>{ const g = new T.ExtrudeGeometry(rr(w, h, r), { depth: len, curveSegments: 12,
  bevelEnabled: !!bev, bevelThickness: bev || 0, bevelSize: bev || 0, bevelSegments: 4 }); g.rotateX(-Math.PI/2); return g; };

// the splitter where the two leads join: a small capsule on the cable
const splitter = new T.Group(); model.add(splitter);
splitter.add(mesh(lathe([[.0001, -.15], [.03, -.145], [.05, -.125], [.058, -.09], [.058, .09], [.05, .125], [.03, .145], [.0001, .15]], 40), WHITE, 'PodBud'));
// the volume remote on the right lead: a long flat capsule, + toward the bud, - toward the splitter
const remote = new T.Group(); remote.name = 'PodRemote'; model.add(remote);
{ const RL = .52, RR = .1, pts = [];
  for (let i = 0; i <= 10; i++){ const a = -Math.PI/2 + i/10*Math.PI/2; pts.push([Math.max(.0001, RR*Math.cos(a)), -RL + RR*Math.sin(a)]); }
  for (let i = 0; i <= 10; i++){ const a = i/10*Math.PI/2; pts.push([Math.max(.0001, RR*Math.cos(a)), RL + RR*Math.sin(a)]); }
  const b = mesh(lathe(pts, 48), WHITE, 'PodBud'); b.scale.set(1.05, 1, .66); remote.add(b);
  const top = RR*.66 + .001, bar = (w, h, y)=>{ const m = mesh(new T.PlaneGeometry(w, h), WELL, 'PodWell'); m.position.set(0, y, top); remote.add(m); };
  bar(.07, .011, .36); bar(.011, .07, .36); bar(.07, .011, -.36); }
// the plug at the cable's end: a collar, a flat housing, and the flat blade
const plug = new T.Group(); model.add(plug);
{ const r = mesh(new T.CylinderGeometry(.05, CR, .08, 32), CABLE, 'PodCable'); r.position.y = .04; plug.add(r);
  plug.add(mesh(lathe([[.0001, .08], [.05, .08], [.062, .1], [.062, .2], [.0001, .22]], 40), WHITE, 'PodBud'));
  const h = mesh(slab(.19, .06, .028, .44, .025), WHITE, 'PodBud'); h.position.y = .225; plug.add(h);
  const p = mesh(slab(.17, .05, .024, .2), PIN, 'PodPin'); p.position.y = .69; plug.add(p); }

// ---------- the cradle: a lift-up insert that holds the buds over the cable well ----------
// A plate resting on the ledge inside the body, hinged along its back edge. Each bud's head sits in a shallow
// cup in it, the stem hanging down through the cup into the well below, where the cable is coiled. A slot runs
// from each cup to the plate's front edge: lift a bud out and its lead slides out through the slot, then flip
// the cradle up against the open lid and the coil, remote, splitter and plug all come straight out of the well.
const INNER = WHITE.clone(); INNER.side = T.DoubleSide;
const CUP_R = .3, CUP_RIM = Math.sqrt(CUP_R**2 - (TRAY - BUD_Y)**2);   // the cup's sphere, and its radius at the plate's top
const SLOT = .055;                           // half the slot's width: room for the cable, not the stem
const CR_Z = -D/2 + WALL + .006;             // the cradle's hinge line, at the back of the plate
const cradle = new T.Group(); cradle.name = 'PodCradle'; cradle.position.set(0, TRAY, CR_Z); caseG.add(cradle);
const cradleIn = new T.Group(); cradleIn.position.set(0, -TRAY, -CR_Z); cradle.add(cradleIn);
{ // the plate's outline: the inside of the body less a hair, with a keyhole for each bud opening to the front edge
  const pts = section(WALL + .006), b = D/2 - WALL - .006, out = [];
  // the front edge runs from the end of the first corner (index NC) to the start of the second (NC + 1), toward -x
  pts.forEach(([x, z], i)=>{
    out.push([x, z]);
    if (i !== NC) return;
    for (const cx of [BUD_X, -BUD_X]){
      const zc = Math.sqrt(CUP_RIM**2 - SLOT**2), a0 = Math.atan2(zc, SLOT), a1 = Math.PI - a0 - Math.PI*2;
      out.push([cx + SLOT, b]);
      for (let k = 0; k <= 40; k++){ const a = a0 + (a1 - a0)*k/40; out.push([cx + CUP_RIM*Math.cos(a), CUP_RIM*Math.sin(a)]); }
      out.push([cx - SLOT, b]);
    }
  });
  const sh = new T.Shape(out.map(([x, z])=>V2(x, -z)));
  const g = new T.ExtrudeGeometry(sh, { depth: TRAY - LEDGE, bevelEnabled: false, curveSegments: 1 }); g.rotateX(-Math.PI/2);
  const plate = mesh(g, WHITE, 'PodCradle'); plate.position.y = LEDGE; cradleIn.add(plate);
  // the cups: a band of the sphere round each head, from the plate down to a hole the stem fits through,
  // open at the front where the slot is
  const th0 = Math.acos((TRAY - BUD_Y)/CUP_R), th1 = Math.PI - Math.asin(.135/CUP_R), gap = Math.asin(SLOT/.2);
  for (const cx of [BUD_X, -BUD_X]){
    const cup = mesh(new T.SphereGeometry(CUP_R, 64, 10, Math.PI/2 + gap, Math.PI*2 - 2*gap, th0, th1 - th0), INNER, 'PodCradle');
    cup.position.set(cx, BUD_Y, 0); cradleIn.add(cup);
  }
}
const CRADLE_UP = 1.62;                      // radians: up and back, leaning just inside the open lid

// ---------- helpers ----------
const Y = new T.Vector3(0, 1, 0);
const V3 = (x, y, z)=>new T.Vector3(x, y, z);
const spaced = (pts, n)=>{ const c = new T.CatmullRomCurve3(pts, false, 'centripetal'); c.arcLengthDivisions = Math.max(200, pts.length*12); return c.getSpacedPoints(n - 1); };
const lenOf = (pts)=>{ let l = 0; for (let i = 1; i < pts.length; i++) l += pts[i].distanceTo(pts[i - 1]); return l; };
const clamp01 = (k)=>Math.min(1, Math.max(0, k));
const ease = (k)=>k < .5 ? 2*k*k : 1 - ((-2*k + 2)**2)/2;
const _a = new T.Vector3(), _b = new T.Vector3(), _d = new T.Vector3(), _n = new T.Vector3();
// turn `obj` so its +y runs along `dir` and its +z is as near straight up as it can be
const _x = new T.Vector3(), _y = new T.Vector3(), _z = new T.Vector3(), _m = new T.Matrix4();
function orient(obj, dir){
  _y.copy(dir).normalize(); _z.copy(Y).addScaledVector(_y, -_y.y);
  if (_z.lengthSq() < 1e-6) _z.set(0, 0, 1).addScaledVector(_y, -_y.z);
  _z.normalize(); _x.crossVectors(_y, _z); obj.quaternion.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
}

// ---------- the wearer: the person from the pillowcase, as a smooth mannequin bust ----------
// It stands behind and to the right of the case, facing the front (+z), about 150 of its profile pixels to the
// inch: the leads just reach round the neck from a splitter at the back, and the buds hang on the chest.
// Between uses it waits off to the right, and is wheeled in on its stand when the earphones come out.
const BUST_K = (1/150)/BUST_S;                // world inches per bust unit: a neck about as big, against the leads, as a person's
const BUST_AT = V3(5.4, BUST_END*BUST_S*BUST_K, -2.3), BUST_AWAY = 16;
const bust = new T.Group(); bust.name = 'PodWearer'; model.add(bust);
bust.position.copy(BUST_AT); bust.rotation.y = Math.PI/2; bust.scale.setScalar(BUST_K);
const SKIN = new T.MeshStandardMaterial({ color: 0x3a3a3a, roughness: .55, metalness: 0, name: 'Silhouette' });
bust.add(mesh(bustGeo(T), SKIN, 'Silhouette'));
bust.updateMatrix();
const BUST_M = bust.matrix.clone();           // where it stands when worn
const PX = BUST_S*BUST_K;                     // one profile pixel, in inches
// a point on the wearer (t round the body from the front, y in profile px, `out` px off the skin), where it stands
const ON = (t, y, out = 0)=>new T.Vector3(...bustPoint(t, y, out)).applyMatrix4(BUST_M);
const HEAD_TOP = BUST_AT.y + (BUST_BOTTOM - 78)*PX;

// ---------- the cable as a rope: particles joined by fixed distances ----------
// Three runs share the splitter: each lead from its bud's stem to the splitter, and the main run from the splitter
// to the plug. Each bud is a rigid three-particle stick (foot, middle, head), the remote a rigid straight piece of
// the right lead, the plug a stick off the main run's end. Gravity, air drag, friction and contact with the table,
// the case and the wearer do the rest.
const SEG = .08;                              // particle spacing along the cable, inches
const NP = 900;
const P = new Float32Array(NP*3), O = new Float32Array(NP*3), RP = new Float32Array(NP*3);   // now, before, at rest
const IW = new Float32Array(NP), RAD = new Float32Array(NP), WELL_IN = new Uint8Array(NP);
const PINS = new Array(NP).fill(null);
let np = 0;
function add(v, w, r){ const i = np++; P[i*3] = RP[i*3] = O[i*3] = v.x; P[i*3+1] = RP[i*3+1] = O[i*3+1] = v.y; P[i*3+2] = RP[i*3+2] = O[i*3+2] = v.z; IW[i] = w; RAD[i] = r; return i; }
const CON = [];                                // [i, j, rest length, stiffness]
const link = (i, j, k = 1)=>{ CON.push([i, j, Math.hypot(RP[i*3] - RP[j*3], RP[i*3+1] - RP[j*3+1], RP[i*3+2] - RP[j*3+2]), k]); };
const at = (i, out = new T.Vector3())=>out.set(P[i*3], P[i*3+1], P[i*3+2]);

// ---------- at rest in the case: coiled in the well under the cradle ----------
// The stems hang down through their cups; each lead winds once round the floor of the well to the splitter, the
// right one up over the coil to the remote lying straight across the front; the main run is wound in a flat oval
// round both stems, layer on layer, and ends with the plug lying across the back.
const inPose = buds.map((b, k)=>({ p: V3(k ? BUD_X : -BUD_X, BUD_Y, 0), q: new T.Quaternion() }));
const S_IN = V3(-.12, .12, .14), REM_IN = V3(0, .8, .25), PLUG_IN = V3(.3, .76, -.25);
const RT_HL = .45, RT_R = .3, RT_P = 4*RT_HL + 2*Math.PI*RT_R;     // the oval: half its straight, its end radius, its length
function oval(u, y){ u = ((u % RT_P) + RT_P) % RT_P;
  if (u < 2*RT_HL) return V3(-RT_HL + u, y, RT_R); u -= 2*RT_HL;
  if (u < Math.PI*RT_R){ const a = u/RT_R; return V3(RT_HL + RT_R*Math.sin(a), y, RT_R*Math.cos(a)); } u -= Math.PI*RT_R;
  if (u < 2*RT_HL) return V3(RT_HL - u, y, -RT_R); u -= 2*RT_HL;
  const a = u/RT_R; return V3(-RT_HL - RT_R*Math.sin(a), y, -RT_R*Math.cos(a)); }
// a path from `pre`, round the oval at height y from u0 as far as it takes, then on through `post`, `len` long
function wound(pre, u0, y, post, len){
  const make = (X)=>{ const w = []; for (let u = 0; u <= X; u += .05) w.push(oval(u0 + u, y)); return [...pre, ...w, ...post]; };
  let lo = 0, hi = 12;
  for (let k = 0; k < 30; k++){ const m = (lo + hi)/2; if (lenOf(spaced(make(m), 400)) < len) lo = m; else hi = m; }
  return make(lo);
}
const footIn = (k)=>V3(k ? BUD_X : -BUD_X, BUD_Y - TIP, 0);
const LEAD_L = 4.4, REMOTE_S = 2.1;           // the leads' length, and how far down the right one the remote's middle is
const leadInL = wound([footIn(0), footIn(0).add(V3(0, -.1, 0)), V3(-.6, .14, .22)], 0, .12, [S_IN.clone()], LEAD_L);
const leadInR = [...wound([footIn(1), footIn(1).add(V3(0, -.1, 0)), V3(.62, .24, .2)], 2*RT_HL, .21,
  [V3(.7, .6, .25), V3(.62, REM_IN.y, .25), REM_IN.clone()], REMOTE_S),
  ...wound([V3(-.62, REM_IN.y, .25), V3(-.7, .45, .2)], RT_P/2 + 2*RT_HL, .16, [V3(-.4, .14, .14), S_IN.clone()], LEAD_L - REMOTE_S + .62).slice(0)];
const mainIn = (()=>{
  const L = 16.3, pts = [S_IN.clone(), V3(-.3, .3, .26)]; let l = .25, u = .25;   // L: the cable's own length
  while (l < L - 1.4){ u += .03; const p = oval(u, .3 + 2.05*CR*(u/RT_P)); l += p.distanceTo(pts[pts.length - 1]); pts.push(p); }
  const e = pts[pts.length - 1];
  pts.push(V3(e.x, PLUG_IN.y, e.z), V3(.75, PLUG_IN.y, -.22), PLUG_IN.clone().add(V3(.25, 0, 0)), PLUG_IN.clone());
  return pts;
})();
const resample = (pts)=>{ const c = new T.CatmullRomCurve3(pts, false, 'centripetal'); c.arcLengthDivisions = pts.length*12;
  const n = Math.max(2, Math.round(c.getLength()/SEG)); return c.getSpacedPoints(n); };

// the particles
// inverse weights, in units of one .08" length of cable. Lighter than life for the buds and remote (a real bud weighs
// as much as a foot of cable): a much heavier particle on the end of light ones is more than the solver can hold
// taut, and the drape comes out the same, since friction does the holding
const W_CABLE = 1, W_FOOT = .3, W_MID = .3, W_HEAD = .2, W_REMOTE = .5, W_PLUG = .3, W_SPLIT = .5;
const S = add(S_IN, W_SPLIT, .06);
const runs = [], budIx = [];
[leadInL, leadInR].forEach((path, k)=>{
  const pts = resample(path), run = [];
  pts.forEach((p, i)=>{ if (i < pts.length - 1) run.push(add(p, i === 0 ? W_FOOT : W_CABLE, i === 0 ? .07 : CR)); });
  run.push(S); runs.push(run);
  // the bud: its foot is the lead's first particle; a middle and a head above it make it a rigid stick
  const f = run[0], head = inPose[k].p;
  const m = add(head.clone().add(V3(0, -TIP/2, 0)), W_MID, .1), h = add(head, W_HEAD, .25);
  link(f, m); link(m, h); link(f, h);
  CON.push([run[1], m, SEG + TIP/2, .25]);     // the strain relief keeps the cable leaving in line with the stem
  budIx.push({ f, m, h });
});
const mainPts = resample(mainIn), mainRun = [S];
mainPts.forEach((p, i)=>{ if (i > 0) mainRun.push(add(p, i === mainPts.length - 1 ? W_PLUG : W_CABLE, i === mainPts.length - 1 ? .12 : CR)); });
runs.push(mainRun);
// the plug: a stick off the end, along the cable
const plugEnd = mainRun[mainRun.length - 1];
const plugDir = at(plugEnd).sub(at(mainRun[mainRun.length - 3])).normalize();
const plugTip = add(at(plugEnd).addScaledVector(plugDir, .9), W_PLUG, .12);
link(plugEnd, plugTip); link(mainRun[mainRun.length - 2], plugTip);
// along each run: the cable's length, and a little stiffness against bending
for (const run of runs) for (let i = 2; i < run.length; i++) CON.push([run[i - 2], run[i], 2*SEG*.995, .15]);
// the length itself is solved along each whole run at once (a tridiagonal system per run), so a long cable holding a
// heavy bud doesn't stretch the way one link at a time would let it
const chains = runs.map((run)=>{ const m = run.length - 1, f = ()=>new Float32Array(m);
  return { ix: Int32Array.from(run), L: Float32Array.from(run.slice(1), (j, n)=>Math.hypot(RP[j*3] - RP[run[n]*3], RP[j*3+1] - RP[run[n]*3+1], RP[j*3+2] - RP[run[n]*3+2])),
    nx: f(), ny: f(), nz: f(), r: f(), a: f(), o: f(), cp: f(), dp: f() }; });
function solveChain(c){
  const { ix, L, nx, ny, nz, r, a, o, cp, dp } = c, m = L.length, w = (j)=>PINS[ix[j]] ? 0 : IW[ix[j]];
  for (let j = 0; j < m; j++){ const p = ix[j]*3, q = ix[j + 1]*3;
    const dx = P[q] - P[p], dy = P[q+1] - P[p+1], dz = P[q+2] - P[p+2], l = Math.hypot(dx, dy, dz) || 1e-9;
    nx[j] = dx/l; ny[j] = dy/l; nz[j] = dz/l; r[j] = L[j] - l; a[j] = w(j) + w(j + 1); }
  for (let j = 0; j < m - 1; j++) o[j] = -w(j + 1)*(nx[j]*nx[j+1] + ny[j]*ny[j+1] + nz[j]*nz[j+1]);
  for (let j = 0; j < m; j++){ if (!a[j]){ a[j] = 1; r[j] = 0; }
    const sub = j ? o[j - 1] : 0, den = a[j] - (j ? sub*cp[j - 1] : 0);
    cp[j] = j < m - 1 ? o[j]/den : 0; dp[j] = (r[j] - (j ? sub*dp[j - 1] : 0))/den; }
  for (let j = m - 2; j >= 0; j--) dp[j] -= cp[j]*dp[j + 1];
  for (let j = 0; j < m; j++){ const l = dp[j], p = ix[j]*3, q = ix[j + 1]*3, wp = w(j), wq = w(j + 1);
    P[q] += wq*l*nx[j]; P[q+1] += wq*l*ny[j]; P[q+2] += wq*l*nz[j];
    P[p] -= wp*l*nx[j]; P[p+1] -= wp*l*ny[j]; P[p+2] -= wp*l*nz[j]; }
}
// the remote: the right lead's particles within its length of the remote's middle, held in a straight line
const remIx = (()=>{ const r = runs[1]; let l = 0, mid = 0; for (let i = 1; i < r.length; i++){ l += SEG; if (l <= REMOTE_S) mid = i; }
  const half = Math.round(.58/SEG); return r.slice(Math.max(1, mid - half), mid + half + 1); })();
remIx.forEach((i)=>{ IW[i] = W_REMOTE; RAD[i] = .1; });
const rA = remIx[0], rB = remIx[remIx.length - 1];
remIx.forEach((i)=>{ if (i !== rA) link(rA, i); if (i !== rB) link(rB, i); });
for (let i = 0; i < np; i++) WELL_IN[i] = 1;
// tidying the coil leaves alone the buds and the stretch of each lead nearest them until the buds go back in
const KEEP = new Uint8Array(np);
for (const k of [0, 1]){ runs[k].slice(0, 25).forEach((i)=>{ KEEP[i] = 1; }); KEEP[budIx[k].m] = KEEP[budIx[k].h] = 1; }

// ---------- contact ----------
const G = 386;                                  // gravity, inches per second squared
const MU_S = .55, MU_K = .4;                    // friction: rubbery cable on skin, table, plastic
const OUT_C = [W/2, D/2, RC], IN_C = [W/2 - WALL, D/2 - WALL, RC - WALL];
// a rounded rectangle's signed distance in the plan, and which way is out
function sdRR(x, z, [hx, hz, r], n){
  const qx = Math.abs(x) - (hx - r), qz = Math.abs(z) - (hz - r);
  const ox = Math.max(qx, 0), oz = Math.max(qz, 0), ol = Math.hypot(ox, oz);
  if (ol > 0){ n.set(Math.sign(x)*ox/ol, 0, Math.sign(z)*oz/ol); return ol - r; }
  if (qx > qz) n.set(Math.sign(x), 0, 0); else n.set(0, 0, Math.sign(z));
  return Math.max(qx, qz) - r;
}
// push particle i out to distance r along n (unit) when it is closer than r; with friction against its last step
// Contact pushes a particle out along the surface's normal, and adds up how hard it had to push over the step; friction
// is applied once at the end of the step from that total (applying it at every pass would undo the cable's own
// length corrections, and a lead wrapped round a neck could never pull taut)
const PUSH = new Float32Array(NP), PN = new Float32Array(NP*3), PMU = new Float32Array(NP);
function contact(i, d, n, r, mu = 1){
  if (d >= r) return;
  const pen = r - d, k = i*3;
  P[k] += n.x*pen; P[k+1] += n.y*pen; P[k+2] += n.z*pen;
  PUSH[i] += pen; PN[k] = n.x; PN[k+1] = n.y; PN[k+2] = n.z; PMU[i] = Math.max(PMU[i], mu);
}
function friction(){
  for (let i = 0; i < np; i++){ const pen = PUSH[i]; if (!pen || PINS[i]) continue; const k = i*3, mu = PMU[i];
    let tx = P[k] - O[k], ty = P[k+1] - O[k+1], tz = P[k+2] - O[k+2];
    const dn = tx*PN[k] + ty*PN[k+1] + tz*PN[k+2]; tx -= dn*PN[k]; ty -= dn*PN[k+1]; tz -= dn*PN[k+2];
    const tl = Math.hypot(tx, ty, tz); if (tl < 1e-9) continue;
    const f = tl < mu*MU_S*pen ? 1 : Math.min(1, mu*MU_K*pen/tl);
    P[k] -= tx*f; P[k+1] -= ty*f; P[k+2] -= tz*f; }
}
// the wearer: its surface distance from the traced cross-sections, the normal from the gradient
const BOX_R = 3.6, BOX_TOP = HEAD_TOP + .3;
function wearer(i){
  const k = i*3, x = P[k] - bust.position.x, y = P[k+1] - bust.position.y, z = P[k+2] - bust.position.z, r = RAD[i] + .025;   // a hair's margin: the distance is close to the drawn surface, not exact
  if (y > BOX_TOP - BUST_AT.y + r || Math.abs(x) > BOX_R || Math.abs(z) > BOX_R) return;
  // into the bust's own frame (face toward -x), in profile pixels
  const X = (-z/BUST_K)/BUST_S + 450, Yp = BUST_BOTTOM - (y/BUST_K)/BUST_S, Z = (x/BUST_K)/BUST_S, e = 2;
  const d0 = bustDist(X, Yp, Z), rp = r/PX;
  if (d0 > rp + 8) return;
  const gx = bustDist(X + e, Yp, Z) - bustDist(X - e, Yp, Z), gy = bustDist(X, Yp + e, Z) - bustDist(X, Yp - e, Z), gz = bustDist(X, Yp, Z + e) - bustDist(X, Yp, Z - e);
  const gl = Math.hypot(gx, gy, gz) || 1;
  // back to the world: bust x is world -z, bust y is image -Y, bust z is world x
  _n.set(gz/gl, -gy/gl, -gx/gl);
  contact(i, d0/(gl/(2*e))*PX, _n, r, 2.5);   // rubbery cable on skin grips
}
// the case: walls round the well, its floor, and the cradle's plate while it is down; a particle in the well stays
// in it until it leaves over the rim, one outside stays out
function caseHit(i){
  const k = i*3, x = P[k], y = P[k+1], z = P[k+2], r = RAD[i];
  if (y > YS + r) { WELL_IN[i] = 0; return; }
  const dOut = sdRR(x, z, OUT_C, _n);
  if (dOut > r) { WELL_IN[i] = 0; return; }
  const dIn = sdRR(x, z, IN_C, _b);
  if (!WELL_IN[i] && dIn < -r && y > YS - .02) WELL_IN[i] = 1;   // dropped in over the rim
  if (WELL_IN[i]){
    contact(i, -dIn, _b.negate(), r, .15);
    _n.set(0, 1, 0); contact(i, P[k+1] - WALL, _n, r, .3);
    // the cradle's plate, while it is down: solid but for the cups and slots
    if (cradleA < .02){
      const py = P[k+1], top = TRAY, bot = LEDGE;
      if (py > bot - r && py < top + r){
        const near = Math.abs(Math.abs(P[k]) - BUD_X), inHole = Math.hypot(near, P[k+2]) < CUP_RIM || (near < SLOT && P[k+2] > 0);
        if (!inHole){ const up = O[k+1] > (top + bot)/2; _n.set(0, up ? 1 : -1, 0); contact(i, up ? py - top : bot - py, _n, r, .15); }
      }
    }
  } else {
    // outside: off the wall, or up onto the rim, whichever is nearer
    const over = YS - y;
    if (dOut < r){ if (over < r - dOut) { _b.set(0, 1, 0); contact(i, y - YS, _b, r, .15); } else contact(i, dOut, _n, r, .15); }
  }
}

// ---------- stepping ----------
let simOn = false, calm = 0;
function step(h){
  const damp = Math.exp(-1.2*h);
  for (let i = 0; i < np; i++){ const k = i*3;
    if (PINS[i]){ O[k] = P[k]; O[k+1] = P[k+1]; O[k+2] = P[k+2]; P[k] = PINS[i].x; P[k+1] = PINS[i].y; P[k+2] = PINS[i].z; continue; }
    const vx = (P[k] - O[k])*damp, vy = (P[k+1] - O[k+1])*damp, vz = (P[k+2] - O[k+2])*damp;
    O[k] = P[k]; O[k+1] = P[k+1]; O[k+2] = P[k+2];
    P[k] += vx; P[k+1] += vy - G*h*h; P[k+2] += vz;
  }
  PUSH.fill(0); PMU.fill(0);
  for (let it = 0; it < 6; it++){
    for (const c of chains) solveChain(c);
    for (let c = 0; c < CON.length; c++){ const [i, j, L, s] = CON[c];
      const wi = PINS[i] ? 0 : IW[i], wj = PINS[j] ? 0 : IW[j], ws = wi + wj; if (!ws) continue;
      const a = i*3, b = j*3, dx = P[b] - P[a], dy = P[b+1] - P[a+1], dz = P[b+2] - P[a+2], dl = Math.hypot(dx, dy, dz) || 1e-9;
      const f = s*(dl - L)/(dl*ws);
      P[a] += dx*f*wi; P[a+1] += dy*f*wi; P[a+2] += dz*f*wi; P[b] -= dx*f*wj; P[b+1] -= dy*f*wj; P[b+2] -= dz*f*wj;
    }
    for (let i = 0; i < np; i++){ if (PINS[i]) continue;
      const k = i*3; _n.set(0, 1, 0); contact(i, P[k+1], _n, RAD[i]);       // the table
      caseHit(i); if (bust.visible) wearer(i); }
  }
  friction();
}

// ---------- drawing it: tubes along the runs, the buds, remote, splitter and plug on their particles ----------
const tubes = runs.map(()=>{ const m = mesh(new T.BufferGeometry(), CABLE, 'PodCable'); model.add(m); return m; });
const budX = buds.map(()=>V3(1, 0, 0));        // each bud's speaker axis, carried along from frame to frame
function draw(){
  runs.forEach((run, k)=>{
    const pts = run.map((i)=>at(i));
    const g = new T.TubeGeometry(new T.CatmullRomCurve3(pts, false, 'centripetal'), pts.length*2, CR, 12, false);
    tubes[k].geometry.dispose(); tubes[k].geometry = g;
  });
  buds.forEach((b, k)=>{ const { f, h } = budIx[k];
    at(h, b.position); _y.subVectors(b.position, at(f, _a)).normalize();
    const x = budX[k]; x.addScaledVector(_y, -x.dot(_y)); if (x.lengthSq() < 1e-6) x.set(0, 0, 1).addScaledVector(_y, -_y.z); x.normalize();
    _z.crossVectors(x, _y); b.quaternion.setFromRotationMatrix(_m.makeBasis(x, _y, _z));
  });
  at(S, splitter.position); orient(splitter, _d.subVectors(at(mainRun[2], _a), splitter.position));
  at(plugEnd, plug.position); orient(plug, _d.subVectors(at(plugTip, _a), plug.position));
  at(rA, _a); at(rB, _b); remote.position.addVectors(_a, _b).multiplyScalar(.5); orient(remote, _d.subVectors(_a, _b));
  remote.position.addScaledVector(_z, .066 - CR);
}
function toRest(){
  P.set(RP); O.set(RP); PINS.fill(null); WELL_IN.fill(1, 0, np); buds.forEach((b, k)=>budX[k].set(1, 0, 0));
  cradleA = 0; cradleV = 0; cradle.rotation.x = 0; draw();
}

// ---------- the hands: moves that carry parts of it, as a person would ----------
// A move takes particle i (from wherever it is when the move starts) along a smooth path through the given points,
// speeding up and slowing down, and lets go at the end unless told to hold.
const moves = [];
function carry(i, t0, t1, via, hold){ moves.push({ i, t0, t1, via, hold, curve: null }); }
// carry a whole bud upright, by its head, foot and middle together
function carryUpright(k, t0, t1, via){ const { f, m, h } = budIx[k];
  carry(h, t0, t1, via, true);
  carry(m, t0, t1, via.map((v)=>typeof v === 'function' ? ()=>v().add(V3(0, -TIP/2, 0)) : v.clone().add(V3(0, -TIP/2, 0))), true);
  carry(f, t0, t1, via.map((v)=>typeof v === 'function' ? ()=>v().add(V3(0, -TIP, 0)) : v.clone().add(V3(0, -TIP, 0))), true); }
function runMoves(t){
  for (const mv of moves){
    if (t < mv.t0 || mv.done) continue;
    if (!mv.curve){ moves.forEach((o)=>{ if (o !== mv && o.i === mv.i && o.t0 < mv.t0) o.done = true; });   // this hand takes over
      const pts = [at(mv.i), ...mv.via.map((v)=>typeof v === 'function' ? v() : v)]; mv.curve = new T.CatmullRomCurve3(pts, false, 'centripetal'); }
    const u = clamp01((t - mv.t0)/(mv.t1 - mv.t0));
    PINS[mv.i] = mv.curve.getPointAt(ease(u));
    if (u >= 1 && !mv.hold){ PINS[mv.i] = null; mv.done = true; }
  }
}
const release = (...ix)=>ix.forEach((i)=>{ PINS[i] = null; moves.forEach((mv)=>{ if (mv.i === i && mv.t0 <= sT) mv.done = true; }); });

// ---------- the two scripts: putting them on, and putting them away ----------
let script = null, sT = 0, queued = null;
let cradleA = 0, cradleV = 0, cradleGoal = 0, bustX = BUST_AWAY, bustGoal = BUST_AWAY, bustV = 0;
const NECK_BACK = ON(Math.PI, 700, 6), ABOVE = (x, z)=>V3(x, HEAD_TOP + .5, z);
const FRONT = (s)=>ON(s*.42, 738, 7);         // either side of the front of the neck, where the buds are let go
function wearScript(){
  moves.length = 0;
  const [L, R] = budIx;
  // lift both buds straight up out of their cups, and hold them over the case
  carryUpright(0, 0, .8, [inPose[0].p.clone().add(V3(0, 1.5, 0))]);
  carryUpright(1, 0, .8, [inPose[1].p.clone().add(V3(0, 1.5, 0))]);
  // then hold each by the cable just above its stem: the bud swings down and hangs
  script.at.push([1.05, ()=>{ release(L.h, L.m, R.h, R.m); cradleGoal = CRADLE_UP; bustGoal = BUST_AT.x; }]);
  // the other hand lifts the remote out of the well by its middle, and lets it hang off the right lead
  const remMid = remIx[remIx.length >> 1];
  carry(remMid, 1.15, 1.9, [V3(.3, 1.9, .5), V3(.9, 2.6, .7)], true);
  script.at.push([2.3, ()=>release(remMid)]);
  // once the splitter is behind the neck, the rest of the main run is gathered round the left of the wearer and laid
  // on the table behind, its middle first and then the plug
  const mid = mainRun[Math.round(mainRun.length*.5)];
  const round = [()=>V3(BUST_AT.x - 4.4, .9, BUST_AT.z + .6), ()=>V3(BUST_AT.x - 4, .6, BUST_AT.z - 3.2), ()=>V3(BUST_AT.x - 1.8, .4, BUST_AT.z - 4.5)];
  carry(mid, 5.3, 6.6, [()=>at(mid).add(V3(0, .8, 0)), ...round, ()=>V3(BUST_AT.x - .6, .15, BUST_AT.z - 4.3)]);
  carry(plugTip, 5.8, 7.4, [()=>at(plugTip).add(V3(0, .8, 0)), ...round, ()=>V3(BUST_AT.x + 1.6, .5, BUST_AT.z - 4.8), ()=>V3(BUST_AT.x + 2.8, .15, BUST_AT.z - 4.2)]);
  // the splitter: up, over the wearer's head from the front, and down behind the neck
  carry(S, 2.0, 3.6, [V3(0, 3.4, .3), ()=>ABOVE(BUST_AT.x, BUST_AT.z + 1.6), ()=>ABOVE(BUST_AT.x, BUST_AT.z + .4)], true);
  carry(S, 3.6, 5.0, [()=>ABOVE(BUST_AT.x, BUST_AT.z - .8), ()=>ON(Math.PI, 420, 110), ()=>NECK_BACK.clone().add(V3(0, .4, -.3)), ()=>NECK_BACK.clone()], true);
  // the main run just below the splitter goes over in the same hand, and is set down the middle of the back
  const tail = mainRun[20];
  carry(tail, 2.1, 3.6, [V3(0, 3.0, .3), ()=>ABOVE(BUST_AT.x, BUST_AT.z + 1.4), ()=>ABOVE(BUST_AT.x, BUST_AT.z + .2)], true);
  carry(tail, 3.6, 5.2, [()=>ABOVE(BUST_AT.x, BUST_AT.z - 1.0), ()=>ON(Math.PI, 450, 130), ()=>ON(Math.PI, 760, 60), ()=>ON(Math.PI, 880, 15)], true);
  script.at.push([6.6, ()=>release(S, tail)]);
  // the buds, by their feet: up in front of the shoulders, then down onto the collarbones
  // held wide apart in front while the splitter goes over the head, so the leads slide down either side of it,
  // then brought in to the front of the neck
  // the buds are held up beside the temples while the splitter goes over the top of the head, so each lead runs down
  // its own side; then they're brought down in front and let go at the neck
  for (const [k, s] of [[0, -1], [1, 1]]){ const f = budIx[k].f;
    carry(f, 1.5, 3.4, [V3(s*.7, 3.4, .6), ()=>ON(s*Math.PI/2, 260, 110)], true);
    carry(f, 4.6, 5.8, [()=>ON(s*1.1, 560, 90), ()=>FRONT(s).add(V3(0, .3, .4)), ()=>FRONT(s)]); }
  // and the remote, wherever it has swung to, is brought round to lie at the front of the right collarbone
  carry(remIx[remIx.length >> 1], 5.0, 6.0, [()=>ON(.9, 700, 90), ()=>ON(.5, 790, 30), ()=>ON(.5, 800, 10)]);
  script.end = 9.5;
}
function stowScript(){
  moves.length = 0;
  const [L, R] = budIx;
  bustGoal = BUST_AT.x;
  // the main run gathered up from the table behind, round the left of the wearer, and dropped into the well
  const mid = mainRun[Math.round(mainRun.length*.5)];
  const back = [()=>V3(BUST_AT.x - 1.8, .6, BUST_AT.z - 4.5), ()=>V3(BUST_AT.x - 4, .8, BUST_AT.z - 3.2), ()=>V3(BUST_AT.x - 4.4, 1.2, BUST_AT.z + .6)];
  carry(mid, 0, 1.5, [()=>at(mid).add(V3(0, .6, 0)), ...back, V3(.2, 1.8, .3), V3(.1, .7, 0)]);
  carry(plugTip, .3, 1.9, [()=>at(plugTip).add(V3(0, .6, 0)), ()=>V3(BUST_AT.x, .7, BUST_AT.z - 4.9), ...back, V3(.4, 2.2, 0), V3(.35, .6, -.2)]);
  // the splitter and both buds up off the shoulders together, over the head and across to the case
  carry(S, .5, 3.0, [()=>NECK_BACK.clone().add(V3(0, .6, -.5)), ()=>ABOVE(BUST_AT.x, BUST_AT.z - 1.2), ()=>ABOVE(BUST_AT.x, BUST_AT.z + 1.4), V3(0, 3.6, .2), V3(-.1, .7, .1)]);
  for (const [k, s] of [[0, -1], [1, 1]]) carry(budIx[k].f, .5, 3.0, [()=>FRONT(s).add(V3(0, 1.2, .7)), ()=>ABOVE(BUST_AT.x + s*1.1, BUST_AT.z + 1.8), V3(s*.6, 3.6, .4), V3(s*BUD_X, BUD_Y + 1.9 - TIP, 0)], true);
  script.at.push([3.1, ()=>release(S)]);
  // turn each bud upright over its cup: the head swings up round the held foot
  for (const k of [0, 1]){ const { f, m, h } = budIx[k];
    carry(h, 3.0, 3.6, [()=>at(f).add(V3(0, TIP*.7, .5)), ()=>at(f).add(V3(0, TIP, 0))], true);
    carry(m, 3.0, 3.6, [()=>at(f).add(V3(0, TIP*.4, .3)), ()=>at(f).add(V3(0, TIP/2, 0))], true); }
  // tidy the coil, close the cradle over it, and lower the buds into their cups
  script.at.push([3.7, ()=>{ script.tidy = 3.7; bustGoal = BUST_AWAY; }]);
  script.at.push([4.4, ()=>{ cradleGoal = 0; }]);
  for (const k of [0, 1]) carryUpright(k, 5.1, 5.7, [inPose[k].p.clone()]);
  script.end = 5.8;
}
function start(on){
  out = on; press(outBtn, on); outBtn.textContent = on ? 'Put back' : 'Take out';
  script = { on, at: [], end: 0, tidy: 0 }; sT = 0; simOn = true; calm = 0;
  (on ? wearScript : stowScript)();
  script.at.sort((a, b)=>a[0] - b[0]);
  // worn, they're shown from the front
  if (on){ current = 'front'; ROOT.querySelectorAll('[data-v]').forEach((x)=>press(x, x.dataset.v === 'front')); }
  go(current, true);
}
function tick(dt){
  // the cradle's hinge and the wearer's stand, each pushed toward where the script wants it, with some weight
  for (let k = 0, n = Math.ceil(dt/.005); k < n; k++){ const h = dt/n;
    cradleV += ((cradleGoal - cradleA)*90 - cradleV*16)*h; cradleA += cradleV*h; if (cradleA < 0){ cradleA = 0; cradleV = -cradleV*.2; }
    bustV += ((bustGoal - bustX)*14 - bustV*7.5)*h; bustX += bustV*h; }
  cradle.rotation.x = -cradleA;
  bust.position.x = bustX; bust.visible = bustX < BUST_AWAY - .5; bust.updateMatrix();
  if (!script && !simOn) return;
  if (script){
    sT += dt;
    while (script.at.length && script.at[0][0] <= sT) script.at.shift()[1]();
    runMoves(sT);
    // tidying: everything that isn't held eases back to where it lies at rest
    if (script.tidy){ const u = ease(clamp01((sT - script.tidy)/1.3));
      for (let i = 0; i < np; i++){ if (PINS[i] || (KEEP[i] && sT < 5.1)) continue; const k = i*3;
        for (let c = 0; c < 3; c++){ P[k+c] += (RP[k+c] - P[k+c])*u*.25; O[k+c] = P[k+c]; } } }
    if (sT >= script.end){
      const was = script; script = null; moves.length = 0;
      if (!was.on){ PINS.fill(null); toRest(); simOn = false; }
      if (queued !== null && queued !== out){ const q = queued; queued = null; start(q); } else queued = null;
      return;
    }
  }
  const n = Math.min(12, Math.ceil(dt*240)); for (let k = 0; k < n; k++) step(dt/n);
  draw();
  // asleep once it has settled
  if (!script){ let v = 0; for (let i = 0; i < np*3; i++) v = Math.max(v, Math.abs(P[i] - O[i]));
    calm = v < .0006 ? calm + dt : 0; if (calm > 1.5) simOn = false; }
}

// ---------- state: lid open or shut, earphones in or out ----------
let lidOpen = false, lidA = 0, lidV = 0;      // lid angle 0 (shut) to 1 (open), sprung
let out = false, pending = null;
const LID_OPEN = 1.95;                        // radians, back past upright
function setLid(on){ lidOpen = on; press(openBtn, on); openBtn.textContent = on ? 'Close' : 'Open'; }
function setOut(on){
  if (script){ queued = on; return; }
  if (on === out) return;
  // they can only come out of (or go into) an open case
  if (lidA < .8){ setLid(true); pending = on; return; }
  start(on);
}

// ---------- camera views + controls ----------
const ctr = new T.OrbitControls(cam, renderer.domElement);
ctr.enableDamping = true; ctr.minDistance = 2.5; ctr.maxDistance = 40; ctr.autoRotateSpeed = 1.4;
// each view has a pose for the case alone, and one that takes in the wearer
const V = {
  hero:  { in: [[3.1, 3.7, 6.6], [0, 1.08, 0]],   out: [[11, 9, 18], [3.6, 3.8, -1.2]] },
  front: { in: [[0, 1.4, 7.6], [0, 1.1, 0]],      out: [[3.6, 4.6, 20], [3.6, 4, -1.2]] },
  top:   { in: [[0, 8, 1.4], [0, 1, 0]],          out: [[3.6, 26, .2], [3.6, 0, -2.8]] },
  shop:  { in: [[3.1, 3.7, 6.6], [0, 1.08, 0]] },
};
let current = 'hero', tween = null;
function go(k, keep){ if (!keep) current = k; const [p, t] = V[current][out ? 'out' : 'in'] || V[current].in;
  tween = { p0: cam.position.clone(), t0: ctr.target.clone(), p: new T.Vector3(...p), t: new T.Vector3(...t), s: performance.now(), d: keep ? 1600 : 700 }; }
cam.position.set(...V.hero.in[0]); ctr.target.set(...V.hero.in[1]);

function size(){ const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false);
  cam.aspect = w/h; cam.fov = cam.aspect < 1.3 ? 2*Math.atan(Math.tan(12.5*Math.PI/180)*1.3/cam.aspect)*180/Math.PI : 25; cam.updateProjectionMatrix(); }
const ro = new ResizeObserver(size); ro.observe(view);
let spin = !matchMedia('(prefers-reduced-motion: reduce)').matches;
const sb = document.getElementById('pods-spin'); sb.setAttribute('aria-pressed', spin); ctr.autoRotate = spin;

let last = performance.now(), wasOff = false;
function loop(now){
  const dt = Math.min(1/30, (now - last)/1000); last = now;
  if (ROOT.hidden){ requestAnimationFrame(loop); return; }
  if (tween){ const k = Math.min(1, (now - tween.s)/tween.d), e = ease(k);
    cam.position.lerpVectors(tween.p0, tween.p, e); ctr.target.lerpVectors(tween.t0, tween.t, e); if (k === 1) tween = null; }
  // the lid, on a spring that overshoots a little and settles
  const goal = lidOpen ? 1 : 0;
  for (let k = 0, n = Math.ceil(dt/.01); k < n; k++){ const h = dt/n;
    lidV += ((goal - lidA)*110 - lidV*13)*h; lidA += lidV*h;
    if (!lidOpen && lidA < 0){ lidA = 0; lidV = -lidV*.25; } }
  hinge.rotation.x = -lidA*LID_OPEN;
  if (pending !== null && lidA > .8){ const p = pending; pending = null; if (p !== out) start(p); }
  tick(dt);
  const off = !!view.closest('.prod.offstage');
  if (off !== wasOff){ wasOff = off; if (off){ tween = null; cam.position.set(...V.shop.in[0]); ctr.target.set(...V.shop.in[1]); } }
  ctr.update(); renderer.render(scene, cam); requestAnimationFrame(loop);
}
toRest(); size(); requestAnimationFrame(loop);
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
  const hit = ray.intersectObjects([caseG, ...buds, ...tubes, splitter, plug, remote], true)[0]; if (!hit) return;
  const onCase = caseG.getObjectById(hit.object.id);
  // the earphones: out if they're in, back in if they're out; the case: open or shut it (or put them back first)
  if (!onCase || !lidOpen) { if (onCase) setLid(true); else setOut(!out); }
  else if (out) setOut(false);
  else setLid(false);
});

// back to the default state after every tab change (see RESET_EVENT in useThree), with no easing
window.addEventListener('rtr-reset', (e)=>{
  script = null; moves.length = 0; queued = null; pending = null; out = false; simOn = false;
  press(outBtn, false); outBtn.textContent = 'Take out';
  setLid(false); lidA = 0; lidV = 0; hinge.rotation.x = 0;
  cradleGoal = 0; bustGoal = bustX = BUST_AWAY; bustV = 0; bust.position.x = bustX; bust.visible = false;
  toRest();
  current = 'hero'; if (tween) tween.s = -1e9;
  if (e.detail && e.detail.shop){ wasOff = true; tween = null; cam.position.set(...V.shop.in[0]); ctr.target.set(...V.shop.in[1]); }
});

// hooks for offline export
window.__pods = { scene, model, cam, ctr, renderer, go, V, setLid, setOut, get state(){ return { script: script && { on: script.on, t: sT }, simOn, np, out }; } };
}
