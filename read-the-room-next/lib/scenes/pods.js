// Decor Pods (RTR-OBJ-01, "Not for listening, just decoration."): a white rounded-square earphone case,
// 2in x 2in, after the product tag's drawing. Open the lid and two earbuds sit inside, stems down.
// Take them out and they come out on a cable: these are wired earphones, the whole length of it coiled
// up inside the case, and it all spills out onto the table in loose loops, laid out after the reference
// photo: the buds side by side at the top right, the right lead with its volume remote, the Y splitter
// at the bottom, and the long main run looping round to a flat-blade plug. Not for listening, only to be worn.
// Units are inches. The case stands on the table at y = 0, centred on x = z = 0, its front facing +z.
import { matte, pixelMat } from './lowpoly';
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

// ---------- the earbuds' two poses: standing in the case, and lying on the table ----------
const Y = new T.Vector3(0, 1, 0);
const inPose = buds.map((b, k)=>({ p: new T.Vector3(k ? BUD_X : -BUD_X, BUD_Y, 0), q: new T.Quaternion() }));
// on the table: on its side, nozzle up, the stem running off toward the splitter and dipping to the table
const tipOf = (pose)=>new T.Vector3(0, -TIP, 0).applyQuaternion(pose.q).add(pose.p);
const dirOf = (pose)=>new T.Vector3(0, -1, 0).applyQuaternion(pose.q);
const V3 = (x, y, z)=>new T.Vector3(x, y, z);
const spaced = (pts, n)=>new T.CatmullRomCurve3(pts, false, 'centripetal').getSpacedPoints(n - 1);
const lenOf = (pts)=>{ let l = 0; for (let i = 1; i < pts.length; i++) l += pts[i].distanceTo(pts[i - 1]); return l; };

// ---------- taken out, they're worn: hung round the neck of the person from the pillowcase ----------
// The bust stands behind and to the right of the case, facing the front (+z). About 120 of its profile pixels to the
// inch, so the leads just reach round the neck from a splitter at the back and the buds hang on the chest.
const BUST_K = (1/120)/BUST_S;               // world inches per bust unit
const bust = new T.Group(); bust.name = 'PodWearer'; model.add(bust);
const BUST_Y = BUST_END*BUST_S*BUST_K;
bust.position.set(5, BUST_Y, -2.2); bust.rotation.y = Math.PI/2; bust.scale.setScalar(BUST_K);
// the pillowcase sleeper's own ink, both sides of the surface drawn, with its shading in fine enough steps to read
// as one smooth form rather than bands
const SKIN = pixelMat(T, { color: 0x2a2a2a, cell: .004, lo: .5, hi: 1.1, levels: 96, noise: 0, side: T.DoubleSide, name: 'Silhouette' });
bust.add(mesh(bustGeo(T), SKIN, 'Silhouette'));
bust.updateMatrixWorld(true);
// a point on the wearer (t round the body from the front, y in profile px, `out` px off the skin), in model space
const ON = (t, y, out = 7)=>new T.Vector3(...bustPoint(t, y, out)).applyMatrix4(bust.matrix);
const HEAD_TOP = BUST_Y + (BUST_BOTTOM - 78)*BUST_S*BUST_K;   // the crown, in model space
const BUST_C = bust.position.clone();
// Nothing passes through the wearer: a point that would be inside (or closer than `gap` inches to the skin) is moved
// straight out to that distance. The bust's own frame is in profile pixels, so its distance can be read there.
const _inv = new T.Matrix4(), _l = new T.Vector3();
function clearOf(p, gap){
  if (!bust.visible) return p;
  _l.copy(p).applyMatrix4(_inv);
  const X = _l.x/BUST_S + 450, Yp = BUST_BOTTOM - _l.y/BUST_S, Z = _l.z/BUST_S;
  const g = gap/(BUST_S*bust.scale.x), d = bustDist(X, Yp, Z);
  if (d >= g) return p;
  const e = 2, gx = bustDist(X + e, Yp, Z) - bustDist(X - e, Yp, Z), gy = bustDist(X, Yp + e, Z) - bustDist(X, Yp - e, Z), gz = bustDist(X, Yp, Z + e) - bustDist(X, Yp, Z - e);
  const gl = Math.hypot(gx, gy, gz) || 1, push = (g - d)/Math.max(.5, gl/(2*e));
  _l.set(X + gx/gl*push - 450, BUST_BOTTOM - (Yp + gy/gl*push), Z + gz/gl*push).multiplyScalar(BUST_S);
  return p.copy(_l).applyMatrix4(bust.matrix);
}
// the cable round the neck lies high on the back, stays close in over the shoulders where the neck meets them,
// and drops in a U onto the chest in front
const ring = (yb, yf)=>(t)=>yb + (yf - yb)*((1 + Math.cos(t))/2)**2;
const NECK = ring(698, 800), LOW = ring(712, 870), LOWER = ring(728, 925);
const LEAD_T = .4, FOOT_Y = 945;              // where each lead leaves the neck and hangs, and its foot
const S_OUT = ON(Math.PI, 705);               // the splitter, at the back of the neck
// hanging: head down, the stem running up the chest to the cable, the speaker turned out
function hanging(t, s){
  const foot = ON(t, FOOT_Y, 20), up = ON(t, FOOT_Y - 60, 20).sub(foot).normalize();
  const out = ON(t, FOOT_Y, 40).sub(foot); out.addScaledVector(up, -out.dot(up)).normalize();
  const ly = up.clone().negate(), lx = out.clone().multiplyScalar(s), lz = new T.Vector3().crossVectors(lx, ly);
  const q = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(lx, ly, lz));
  return { p: foot.clone().addScaledVector(up, -TIP).addScaledVector(out, .17), q };
}
const outPose = [hanging(-LEAD_T, 1), hanging(LEAD_T, -1)];
// each lead from its bud up the chest to the neck, round it and back to the splitter; the right one carries the remote
const leadOut = outPose.map((pose, k)=>{
  const sg = k ? 1 : -1, pts = [];
  const tip = tipOf(pose); pts.push(tip, tip.clone().addScaledVector(dirOf(pose), .1));
  for (const y of [900, 860, 820]) pts.push(ON(sg*LEAD_T, y, 20));
  for (let i = 0; i <= 16; i++){ const t = sg*(LEAD_T + (Math.PI - LEAD_T - .12)*i/16); pts.push(ON(t, NECK(t))); }
  pts.push(S_OUT.clone());
  return spaced(pts, NL);
});
// the remote sits straight down the chest, on the hanging part of the right lead
const REMOTE_AT = ON(LEAD_T, 872, 20);
const iR = leadOut[1].reduce((b, p, i)=>p.distanceTo(REMOTE_AT) < leadOut[1][b].distanceTo(REMOTE_AT) ? i : b, 0);
// the main run: from the splitter down the back and once round the shoulders, half round again lower, and
// down the front of the chest with the plug hanging at the end like a pendant
const mainOut = (()=>{ const pts = [S_OUT.clone()];
  for (let i = 1; i <= 48; i++){ const t = Math.PI - i/48*Math.PI*2; pts.push(ON(t, LOW(t))); }
  for (let i = 1; i <= 24; i++){ const t = -Math.PI - i/24*Math.PI, k = i/24; pts.push(ON(t, LOW(t) + (LOWER(t) - LOW(t))*k)); }
  for (const y of [940, 980]) pts.push(ON(0, y, 9));
  return spaced(pts, NM); })();

// coiled in the well under the cradle: the stems hang down through their cups, the leads drop from them to the
// splitter on the floor, and the main run is wound in a flat oval round both stems, layer on layer, as long as it
// is laid out; the remote lies straight across the front on top of the coil, the plug across the back
const S_IN = V3(-.12, .12, .14);
const RT_HL = .45, RT_R = .3, RT_P = 4*RT_HL + 2*Math.PI*RT_R;     // the oval: half its straight, its end radius, its length
function oval(u, y){ u = ((u % RT_P) + RT_P) % RT_P;
  if (u < 2*RT_HL) return V3(-RT_HL + u, y, RT_R); u -= 2*RT_HL;
  if (u < Math.PI*RT_R){ const a = u/RT_R; return V3(RT_HL + RT_R*Math.sin(a), y, RT_R*Math.cos(a)); } u -= Math.PI*RT_R;
  if (u < 2*RT_HL) return V3(RT_HL - u, y, -RT_R); u -= 2*RT_HL;
  const a = u/RT_R; return V3(-RT_HL - RT_R*Math.sin(a), y, -RT_R*Math.cos(a)); }
const REM_IN = V3(0, .62, .25), PLUG_IN = V3(.3, .58, -.25);
const leadIn = inPose.map((pose, k)=>{ const tip = tipOf(pose);
  if (!k) return spaced([tip, tip.clone().add(V3(0, -.1, 0)), V3(-.4, .14, .08), S_IN.clone()], NL);
  // the right lead, its point iR at the remote's middle
  const a = spaced([tip, tip.clone().add(V3(0, -.1, 0)), V3(.66, .38, .2), V3(.55, .62, .25), REM_IN.clone()], iR + 1);
  const b = spaced([REM_IN.clone(), V3(-.55, .62, .25), V3(-.68, .4, .18), V3(-.4, .14, .14), S_IN.clone()], NL - iR);
  return [...a, ...b.slice(1)]; });
const mainIn = (()=>{
  const L = 16.3, pts = [S_IN.clone(), V3(-.3, .12, .26)]; let l = .2, u = .25;   // L: the cable's own length
  const turns = (L - 1.4)/RT_P;
  while (l < L - 1.4){ u += .03; const p = oval(u, .12 + 2.05*CR*(u/RT_P)); l += p.distanceTo(pts[pts.length - 1]); pts.push(p); }
  // up off the top layer and along the back, the plug's end last
  const e = pts[pts.length - 1];
  pts.push(V3(e.x, PLUG_IN.y, e.z), V3(.75, PLUG_IN.y, -.22), PLUG_IN.clone().add(V3(.25, 0, 0)), PLUG_IN.clone());
  return spaced(pts, NM);
})();

// ---------- taking them out: every point travels out over the case and down to its place ----------
// The buds go first, then the leads, the splitter, and the main run behind them, the plug last.
const LEAD_L = Math.max(lenOf(leadOut[0]), lenOf(leadOut[1])), MAIN_L = lenOf(mainOut), ALL_L = LEAD_L + MAIN_L;
const RUNS = [
  { from: leadIn[0], to: leadOut[0], q: leadOut[0].map((_, i)=>i/(NL - 1)*LEAD_L/ALL_L), exit: V3(-BUD_X, H + .5, .1) },
  { from: leadIn[1], to: leadOut[1], q: leadOut[1].map((_, i)=>i/(NL - 1)*LEAD_L/ALL_L), exit: V3(BUD_X, H + .5, .1) },
  { from: mainIn, to: mainOut, q: mainOut.map((_, i)=>(LEAD_L + i/(NM - 1)*MAIN_L)/ALL_L), exit: V3(0, H + .5, .1) },
];
const SPREAD = 2.6, MOVE = 1.1;
// before any of that: the buds lift out of their cups and up in front of the case (their leads sliding out of
// the slots), then the cradle flips up out of the way
const T_LIFT = .8, T_FLIP = .7, T_GO = T_LIFT + T_FLIP, TOTAL = T_GO + SPREAD + MOVE;
const HOVER = [V3(-BUD_X - .1, BUD_Y + 1.85, .5), V3(BUD_X + .1, BUD_Y + 1.85, .5)];
const clamp01 = (k)=>Math.min(1, Math.max(0, k));
const ease = (k)=>k < .5 ? 2*k*k : 1 - ((-2*k + 2)**2)/2;
const _a = new T.Vector3(), _b = new T.Vector3(), _c = new T.Vector3();
// a cubic from where it sits in the case, up out of the opening, over and down to its place
function travel(from, to, exit, u, out){
  if (u <= 0) return out.copy(from);
  if (u >= 1) return out.copy(to);
  let p1 = exit; const p2 = _c.copy(exit).lerp(to, .55); p2.y = Math.max(to.y, exit.y*.9);
  // anything bound for the sides or back of the neck goes straight up out of the case, over the top of the head,
  // and comes down onto its place from behind, never through the wearer
  if (to.z < BUST_C.z + .3 && to.y > BUST_Y + 1){
    p1 = _b.set(exit.x, HEAD_TOP + 2.4, exit.z); p2.set(to.x, HEAD_TOP + 2.4, Math.min(to.z, BUST_C.z) - 1.6); }
  const k = ease(u), m = 1 - k;
  return out.copy(from).multiplyScalar(m*m*m).addScaledVector(p1, 3*m*m*k).addScaledVector(p2, 3*m*k*k).addScaledVector(to, k*k*k);
}
const uOf = (t, q)=>clamp01((t - T_GO - q*SPREAD)/MOVE);

const tubes = RUNS.map(()=>{ const m = mesh(new T.BufferGeometry(), CABLE, 'PodCable'); model.add(m); return m; });
const cur = RUNS.map((r)=>r.from.map((p)=>p.clone()));
const _q = new T.Quaternion(), _p = new T.Vector3(), _d = new T.Vector3();
function place(t){
  // the buds
  // straight up out of the cup first, then forward clear of the cradle
  const up = ease(clamp01(t/(T_LIFT*.6))), fw = ease(clamp01((t - T_LIFT*.35)/(T_LIFT*.65)));
  buds.forEach((b, k)=>{ const u = uOf(t, 0);
    _p.copy(inPose[k].p); _p.y += (HOVER[k].y - _p.y)*up; _p.x += (HOVER[k].x - _p.x)*fw; _p.z += (HOVER[k].z - _p.z)*fw;
    travel(_p, outPose[k].p, _a.copy(_p).add(V3(0, .3, 0)), u, b.position);
    b.quaternion.copy(inPose[k].q).slerp(outPose[k].q, ease(u)); });
  cradle.rotation.x = -CRADLE_UP*ease(clamp01((t - T_LIFT)/T_FLIP));
  // the wearer grows up from its base while the cradle flips, and shrinks away as it closes
  const seen = ease(clamp01((t - T_LIFT)/T_FLIP));
  bust.visible = seen > 0; bust.scale.setScalar(BUST_K*Math.max(.001, seen)); bust.position.y = BUST_Y*seen;
  bust.updateMatrix(); _inv.copy(bust.matrix).invert();
  buds.forEach((b)=>clearOf(b.position, .27));
  // the cable's points; each lead's first two follow its bud's stem
  RUNS.forEach((r, k)=>{
    const pts = cur[k];
    for (let i = 0; i < pts.length; i++) clearOf(travel(r.from[i], r.to[i], r.exit, uOf(t, r.q[i]), pts[i]), CR + .02);
    if (k < 2){ b2tip(buds[k], pts[0], _d); pts[1].copy(pts[0]).addScaledVector(_d, .1); }
    const g = new T.TubeGeometry(new T.CatmullRomCurve3(pts, false, 'centripetal'), pts.length*2, CR, 14, false);
    tubes[k].geometry.dispose(); tubes[k].geometry = g;
  });
  // the splitter on the main run's first point, the plug on its last, each along the cable and flat side down;
  // the remote on the right lead, raised so it rests on the table
  const m = cur[2], r = cur[1];
  splitter.position.copy(m[0]); orient(splitter, _d.subVectors(m[3], m[0]));
  plug.position.copy(m[m.length - 1]); orient(plug, _d.subVectors(m[m.length - 1], m[m.length - 5]));
  remote.position.copy(r[iR]); orient(remote, _d.subVectors(r[iR - 4], r[iR + 4])); remote.position.addScaledVector(_z, .066 - CR);
}
// turn `obj` so its +y runs along `dir` and its +z is as near straight up as it can be
const _x = new T.Vector3(), _y = new T.Vector3(), _z = new T.Vector3(), _m = new T.Matrix4();
function orient(obj, dir){
  _y.copy(dir).normalize(); _z.copy(Y).addScaledVector(_y, -_y.y);
  if (_z.lengthSq() < 1e-6) _z.set(0, 0, 1).addScaledVector(_y, -_y.z);
  _z.normalize(); _x.crossVectors(_y, _z); obj.quaternion.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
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
  // worn, they're shown from the front
  if (on){ current = 'front'; ROOT.querySelectorAll('[data-v]').forEach((x)=>press(x, x.dataset.v === 'front')); }
  go(current, true);
}

// ---------- camera views + controls ----------
const ctr = new T.OrbitControls(cam, renderer.domElement);
ctr.enableDamping = true; ctr.minDistance = 2.5; ctr.maxDistance = 40; ctr.autoRotateSpeed = 1.4;
// each view has a pose for the case alone, and one that takes in everything laid out on the table
const V = {
  hero:  { in: [[3.1, 3.7, 6.6], [0, 1.08, 0]],   out: [[10, 8, 17.5], [3.9, 4, -1]] },
  front: { in: [[0, 1.4, 7.6], [0, 1.1, 0]],      out: [[3.9, 4.6, 20.5], [3.9, 4.3, -1]] },
  top:   { in: [[0, 8, 1.4], [0, 1, 0]],          out: [[3.9, 28, 3], [3.9, 0, -1]] },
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
const sb = document.getElementById('pods-spin'); sb?.setAttribute('aria-pressed', spin); ctr.autoRotate = spin;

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
sb?.addEventListener('click', ()=>{ spin = !spin; ctr.autoRotate = spin; press(sb, spin); });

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
  out = false; outT = 0; pending = null; press(outBtn, false); outBtn.textContent = 'Take out';
  setLid(false); lidA = 0; lidV = 0; hinge.rotation.x = 0; place(0); placedT = 0;
  current = 'hero'; if (tween) tween.s = -1e9;
  if (e.detail && e.detail.shop){ wasOff = true; tween = null; cam.position.set(...V.shop.in[0]); ctr.target.set(...V.shop.in[1]); }
});

// hooks for offline export
window.__pods = { scene, model, cam, ctr, renderer, go, V, setLid, setOut, place };
}

