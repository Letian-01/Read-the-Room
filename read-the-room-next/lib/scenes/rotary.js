// Rotary Saying (RTR-LIV-03, "A more fulfilling way to send messages, vintage style."): a desk rotary
// phone whose dial carries the 26 letters A to Z instead of digits, after the user's reference image.
// The phone is white; the letters sit on a dark ink plate under the white finger wheel, so through each
// finger hole they show as a dark button with a white letter that never blends into the body.
// Like a real dial, the wheel turns clockwise from the letter to the finger stop and runs back.
// Units are inches; the feet stand on y = 0 and the dial faces +z.
import { pixelMat, matte } from './lowpoly';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
const rbox = (T, w, h, d, r = .3)=>new RoundedBoxGeometry(w, h, d, 4, Math.min(w, h, d)*r);

export function initRotary(T) {
const ROOT = document.getElementById('p-rotary');
const view = document.getElementById('rotary-view');
const field = document.getElementById('rotary-word');

// ---------- the dial's geometry: letters run anticlockwise from A, just past the finger stop, round to Z ----------
const LETTERS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const deg = Math.PI/180;
const STOP = -42*deg;            // the finger stop, at about half past four
const FIRST = 44*deg;            // A sits this far anticlockwise of the stop
const STEP = 12.24*deg;          // so Z ends up 10° clockwise of the stop: the longest pull
const RW = 1.73, RH = 1.46, HOLE = .145, RP = 1.77;   // wheel, hole ring and hole radius; the letter plate under it
const angleOf = (i)=>STOP + FIRST + i*STEP;           // where letter i sits at rest
const pullOf = (i)=>FIRST + i*STEP;                   // how far the wheel turns to bring it to the stop

// ---------- the letter plate: an ink disc, each letter a white letter in a fine white ring ----------
const S = 2048, plate = document.createElement('canvas'); plate.width = plate.height = S;
const plateMap = new T.CanvasTexture(plate);
plateMap.encoding = T.sRGBEncoding; plateMap.anisotropy = 8;
function paintPlate(){
  const x = plate.getContext('2d'), k = S/2/RP, P = (vx, vy)=>[S/2 + vx*k, S/2 - vy*k];
  x.fillStyle = '#333333'; x.fillRect(0, 0, S, S);
  x.fillStyle = '#f7f7f7'; x.strokeStyle = '#f7f7f7'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `135 ${Math.round(.235*k)}px "RTR Burns", "TWK Burns", "Helvetica Neue", Helvetica, Arial, sans-serif`;
  [...LETTERS].forEach((ch, i)=>{
    const a = angleOf(i), [cx, cy] = P(Math.cos(a)*RH, Math.sin(a)*RH);
    x.lineWidth = .01*k; x.beginPath(); x.arc(cx, cy, .132*k, 0, 7); x.stroke();
    x.fillText(ch, cx, cy + .008*k);                  // letters stand upright, as on a real dial
  });
  plateMap.needsUpdate = true;
}
paintPlate();
new FontFace('RTR Burns', 'url(/fonts/TWKBurns-VariableUpright.ttf)', { weight: '10 210' }).load()
  .then(f=>{ document.fonts.add(f); paintPlate(); }).catch(()=>{})
  .finally(()=>document.getElementById('rotary-load')?.remove());

// ---------- materials (the studio layer gives each its physical twin by name, see studio.js) ----------
const G = { cell: 1/14, mid: 3, grad: .02 };
const WHITE = matte(T, 0xf2f1ec, G, { name: 'PhoneBody' });
// the turned cups are drawn from both sides, so they read solid from every angle, never see-through
const CUP = matte(T, 0xf2f1ec, G, { name: 'PhoneBody', side: T.DoubleSide });
const WHITE2 = matte(T, 0xe4e3de, G, { name: 'PhoneTrim' });
const CHROME = matte(T, 0xc6c7c8, G, { name: 'Chrome' });
const CORD = matte(T, 0xeeede8, G, { name: 'PhoneCord' });
const FEET = matte(T, 0x8c8c8c, G, { name: 'PhoneFeet' });
const PLATE = pixelMat(T, { map: plateMap, name: 'LetterPlate' });

// ---------- scene ----------
const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.outputEncoding = T.sRGBEncoding; renderer.setClearColor(new T.Color(0xffffff), 0);
view.prepend(renderer.domElement);
const scene = new T.Scene();
const cam = new T.PerspectiveCamera(30, 1, .3, 400);
const model = new T.Group(); model.name = 'RotarySaying'; scene.add(model);
const mesh = (geo, mat, name)=>{ const m = new T.Mesh(geo, mat); if (name) m.name = name; return m; };

// ---------- the base: a plinth on four feet ----------
const PL = 1.0;                                            // top of the plinth
for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]){
  const f = mesh(new T.CylinderGeometry(.34, .38, .14, 24), FEET, 'Foot'); f.position.set(sx*2.55, .07, sz*3.05); model.add(f); }
const plinth = mesh(rbox(T, 6.3, PL - .12, 7.7, .25), WHITE, 'Plinth'); plinth.position.y = .12 + (PL - .12)/2; model.add(plinth);
// a fine parting line where the housing meets the plinth
const seam = mesh(rbox(T, 5.95, .06, 7.25, .4), WHITE2, 'Seam'); seam.position.y = PL + .01; model.add(seam);

// ---------- the housing: lofted from rounded-rectangle sections, its front a flat slope for the dial ----------
// section: [height, half width, front z, back z, corner radius]
const LO = [1.35, 2.75, 3.25, -3.25], HI = [4.45, 2.05, 1.0, -2.4];
const lerp = (a, b, t)=>a.map((v, i)=>v + (b[i] - v)*t);
const SECTIONS = [
  [PL, 2.82, 3.32, -3.32, .62],
  [1.12, 2.8, 3.3, -3.3, .62],
  [...LO, .6],
  [...lerp(LO, HI, .06), .6],
  [...lerp(LO, HI, .5), .56],
  [...lerp(LO, HI, .94), .52],
  [...HI, .5],
  [4.58, 1.95, .88, -2.28, .42],
  [4.65, 1.82, .76, -2.16, .34],
];
function ring([y, hw, zf, zb, r], seg = 10){
  const zc = (zf + zb)/2, hd = (zf - zb)/2, p = [];
  // corners anticlockwise seen from above: +x+z, -x+z, -x-z, +x-z  (x right, z toward the viewer)
  for (const [cx, cz, a0] of [[hw - r, hd - r, 0], [-hw + r, hd - r, .5], [-hw + r, -hd + r, 1], [hw - r, -hd + r, 1.5]])
    for (let i = 0; i <= seg; i++){ const a = (a0 + i/seg*.5)*Math.PI; p.push([cx + r*Math.cos(a), y, zc + cz + r*Math.sin(a)]); }
  return p;
}
{ const rings = SECTIONS.map(s=>ring(s)), n = rings[0].length, pos = [], idx = [];
  rings.forEach(r=>r.forEach(p=>pos.push(...p)));
  for (let k = 0; k < rings.length - 1; k++) for (let i = 0; i < n; i++){
    const j = (i + 1) % n, a = k*n + i, b = k*n + j, c = (k + 1)*n + j, d = (k + 1)*n + i;
    idx.push(a, c, b, a, d, c); }
  // the flat top, fanned from its centre
  const top = SECTIONS[SECTIONS.length - 1], ci = pos.length/3; pos.push(0, top[0], (top[2] + top[3])/2);
  for (let i = 0; i < n; i++) idx.push(ci, (rings.length - 1)*n + (i + 1) % n, (rings.length - 1)*n + i);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  g.computeVertexNormals();
  // make sure the sides face out (flip the winding if the first side face points in)
  const nrm = g.attributes.normal; if (nrm.getX(0) < 0){ for (let i = 0; i < idx.length; i += 3){ const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } g.setIndex(idx); g.computeVertexNormals(); }
  model.add(mesh(g, WHITE, 'Housing')); }

// ---------- the cradle: two prongs on the top and the chrome hook switch between them ----------
const TOP = SECTIONS[SECTIONS.length - 1][0], CZ = -.7;
for (const sx of [-1, 1]){
  const prong = mesh(rbox(T, .78, 1.25, 1.4, .4), WHITE, 'Prong'); prong.position.set(sx*1.5, TOP + .55, CZ); model.add(prong);
  // a shallow saddle on the prong where the handle lies
  const pad = mesh(rbox(T, .62, .12, 1.0, .45), WHITE2, 'ProngPad'); pad.position.set(sx*1.5, TOP + 1.18, CZ); model.add(pad); }
const well = mesh(rbox(T, 2.3, .3, 1.3, .45), WHITE2, 'CradleWell'); well.position.set(0, TOP + .08, CZ); model.add(well);
const hook = mesh(rbox(T, 2.0, .2, .36, .45), CHROME, 'HookSwitch'); hook.position.set(0, TOP + .42, CZ - .25); model.add(hook);
for (const sx of [-1, 1]){ const post = mesh(new T.CylinderGeometry(.07, .07, .4, 16), CHROME, 'HookPost'); post.position.set(sx*.8, TOP + .2, CZ - .25); model.add(post); }

// ---------- the dial, on the sloping front ----------
const slope = new T.Vector2(HI[1 + 1] - LO[2], HI[0] - LO[0]);          // (dz, dy) up the face
const tilt = Math.atan2(-slope.x, slope.y);                          // the face leans back by this much
const dialAt = new T.Vector3(0, (LO[0] + HI[0])/2, (LO[2] + HI[2])/2);
const dial = new T.Group(); dial.name = 'Dial'; dial.position.copy(dialAt); dial.rotation.x = -tilt; model.add(dial);
const faceN = new T.Vector3(0, 0, 1).applyAxisAngle(new T.Vector3(1, 0, 0), -tilt);
// the dial's chrome bezel, the letter plate inside it, and a white collar round the wheel
const bezel = mesh(new T.TorusGeometry(RP + .03, .055, 16, 120), CHROME, 'Bezel'); bezel.position.z = .02; dial.add(bezel);
const plateMesh = mesh(new T.CircleGeometry(RP, 128), PLATE, 'LetterPlate'); plateMesh.position.z = .012; dial.add(plateMesh);
// the finger wheel: white, 26 holes, a raised inner ring and the centre button; it turns about the dial's axis
const wheel = new T.Group(); wheel.name = 'FingerWheel'; wheel.position.z = .03; dial.add(wheel);
{ const s = new T.Shape(); s.absarc(0, 0, RW, 0, Math.PI*2, false);
  [...LETTERS].forEach((_, i)=>{ const a = angleOf(i), h = new T.Path(); h.absarc(Math.cos(a)*RH, Math.sin(a)*RH, HOLE, 0, Math.PI*2, true); s.holes.push(h); });
  const g = new T.ExtrudeGeometry(s, { depth: .15, bevelEnabled: true, bevelThickness: .02, bevelSize: .012, bevelSegments: 3, curveSegments: 24 });
  wheel.add(mesh(g, WHITE, 'Wheel'));
  const ringS = new T.Shape(); ringS.absarc(0, 0, .95, 0, Math.PI*2, false);
  const hole = new T.Path(); hole.absarc(0, 0, .8, 0, Math.PI*2, true); ringS.holes.push(hole);
  const inner = mesh(new T.ExtrudeGeometry(ringS, { depth: .08, bevelEnabled: true, bevelThickness: .02, bevelSize: .02, bevelSegments: 3, curveSegments: 48 }), WHITE, 'WheelRing');
  inner.position.z = .17; wheel.add(inner);
  const label = mesh(new T.CircleGeometry(.8, 96), WHITE2, 'DialLabel'); label.position.z = .172; wheel.add(label);
  const knob = new T.Group(); knob.position.z = .17; wheel.add(knob);
  const cap = mesh(new T.CylinderGeometry(.3, .33, .2, 48), WHITE, 'DialKnob'); cap.rotation.x = Math.PI/2; cap.position.z = .1; knob.add(cap);
  const dome = mesh(new T.SphereGeometry(.3, 48, 16, 0, Math.PI*2, 0, Math.PI/2), WHITE, 'DialDome'); dome.rotation.x = Math.PI/2; dome.scale.set(1, .35, 1); dome.position.z = .2; knob.add(dome); }
// the chrome finger stop: a hook from outside the wheel reaching in over the hole ring
{ const a = STOP, out = new T.Vector3(Math.cos(a), Math.sin(a), 0);
  const P = (r, z)=>out.clone().multiplyScalar(r).setZ(z);
  const path = new T.CatmullRomCurve3([P(RP + .02, .02), P(RP + .03, .2), P(RP - .12, .32), P(RH + .05, .33), P(RH - .14, .3)]);
  dial.add(mesh(new T.TubeGeometry(path, 48, .05, 16, false), CHROME, 'FingerStop'));
  const tip = mesh(new T.SphereGeometry(.055, 24, 12), CHROME, 'FingerStopTip'); tip.position.copy(P(RH - .14, .3)); dial.add(tip);
  const foot = mesh(new T.CylinderGeometry(.09, .1, .06, 24), CHROME, 'FingerStopFoot'); foot.rotation.x = Math.PI/2; foot.position.copy(P(RP + .02, .03)); dial.add(foot); }

// ---------- the handset, across the cradle ----------
const handset = new T.Group(); handset.name = 'Handset'; model.add(handset);
// the handle lies right on the prongs' saddles
const REST = { y: TOP + 1.36, z: CZ };
handset.position.set(0, REST.y, REST.z);
{ const handle = new T.CatmullRomCurve3([[-3.25, -.55], [-2.75, .02], [-1.6, .24], [0, .3], [1.6, .24], [2.75, .02], [3.25, -.55]].map(([x, y])=>new T.Vector3(x, y, 0)));
  const h = mesh(new T.TubeGeometry(handle, 128, .36, 32, false), WHITE, 'Handle'); h.scale.z = 1.18; handset.add(h);
  // the earpiece (left) and mouthpiece (right): turned cups, open face down, leaning slightly outward
  const cupProfile = [[0, .3], [.34, .3], [.56, .2], [.8, -.02], [.97, -.28], [1.06, -.56], [1.08, -.8], [1.03, -.95], [.9, -1.01], [.85, -.97], [0, -.97]].map(([r, y])=>new T.Vector2(r, y));
  for (const sx of [-1, 1]){
    const cup = new T.Group(); cup.position.set(sx*3.55, -.62, 0); cup.rotation.z = sx*.3; handset.add(cup);
    cup.add(mesh(new T.LatheGeometry(cupProfile, 96), CUP, sx < 0 ? 'Earpiece' : 'Mouthpiece'));
    // the cap with its ring of holes, facing down
    const capR = mesh(new T.TorusGeometry(.6, .03, 12, 64), WHITE2, 'CupRing'); capR.rotation.x = Math.PI/2; capR.position.y = -.99; cup.add(capR);
    for (let i = 0; i < 8; i++){ const a = i/8*Math.PI*2, d = mesh(new T.CircleGeometry(.05, 16), FEET, 'CupHole');
      d.rotation.x = Math.PI/2; d.position.set(Math.cos(a)*.32, -.985, Math.sin(a)*.32); cup.add(d); }
    const c0 = mesh(new T.CircleGeometry(.06, 16), FEET, 'CupHole'); c0.rotation.x = Math.PI/2; c0.position.y = -.985; cup.add(c0);
  } }
// where the cord leaves the handset: under the earpiece, toward its outer edge
const CORD_AT = new T.Vector3(-4.45, -.5, 0), CORD_DIR = new T.Vector3(-.955, .2955, 0);   // and straight out of it   // the earpiece's outer end, as on the reference

// ---------- the coiled cord: a helix wound round a path from the earpiece down to the left of the plinth ----------
const cordMesh = mesh(new T.BufferGeometry(), CORD, 'Cord'); model.add(cordMesh);
const sleeve = mesh(new T.CylinderGeometry(.1, .13, .35, 24), WHITE2, 'CordSleeve'); model.add(sleeve);
const plug = mesh(new T.CylinderGeometry(.11, .14, .3, 24), WHITE2, 'CordGrommet'); plug.rotation.z = Math.PI/2; plug.position.set(-3.2, .58, 2.3); model.add(plug);
class Coil extends T.Curve {
  constructor(spine, turns, r, len){ super(); this.spine = spine; this.turns = turns; this.r = r; this.len = len;
    this.F = spine.computeFrenetFrames(600, false); }
  getPoint(t, out = new T.Vector3()){
    const i = Math.min(599, Math.floor(t*600)), p = this.spine.getPointAt(t), th = t*this.turns*Math.PI*2;
    // keep the coil tight at both ends, where the cord is straight and moulded into a sleeve
    // (the first .8in leaves the earpiece straight, so the coil never cuts into it)
    const k = Math.min(1, Math.max(0, (t*this.len - .55)/.3), (1 - t)*this.len/.3);
    return out.copy(p).addScaledVector(this.F.normals[i], Math.cos(th)*this.r*k).addScaledVector(this.F.binormals[i], Math.sin(th)*this.r*k);
  }
}
const _a = new T.Vector3();
function buildCord(){
  handset.updateMatrix(); const A = _a.copy(CORD_AT).applyMatrix4(handset.matrix), D = CORD_DIR.clone().transformDirection(handset.matrix);
  const lift = handset.position.y - REST.y;
  const spine = new T.CatmullRomCurve3([
    A.clone(), A.clone().addScaledVector(D, .6), A.clone().addScaledVector(D, 1.0).add(new T.Vector3(-.3, -.45, .1)),
    A.clone().add(new T.Vector3(-1.05, -1.4, .3)),
    new T.Vector3(-5.0, 3.3 + lift*.4, .7), new T.Vector3(-4.45, 1.5 + lift*.15, 2.3),
    new T.Vector3(-3.95, .55, 3.35), new T.Vector3(-3.4, .48, 3.25), new T.Vector3(-3.4, .58, 2.3), new T.Vector3(-3.32, .58, 2.3),
  ], false, 'centripetal');
  const len = spine.getLength(), turns = Math.round(len/.15);
  const geo = new T.TubeGeometry(new Coil(spine, turns, .17, len), turns*14, .055, 10, false);
  cordMesh.geometry.dispose(); cordMesh.geometry = geo;
  sleeve.position.copy(A).addScaledVector(D, .12); sleeve.quaternion.setFromUnitVectors(new T.Vector3(0, -1, 0), D);
}
buildCord();

// ---------- camera views + controls ----------
const ctr = new T.OrbitControls(cam, renderer.domElement);
ctr.enableDamping = true; ctr.minDistance = 5; ctr.maxDistance = 90; ctr.autoRotateSpeed = 1.4;
const dialEye = dialAt.clone().addScaledVector(faceN, 15.5);
const V = {
  hero:  [[-9.5, 13.5, 26], [0, 2.9, .2]],
  dial:  [[dialEye.x, dialEye.y, dialEye.z], [dialAt.x, dialAt.y, dialAt.z]],
  side:  [[28, 9, 6], [0, 3, 0]],
  top:   [[0, 31, 7], [0, 2.4, .3]],
  shop:  [[-9.5, 13.5, 26], [0, 3.1, .2]],
};
let tween = null;
const ease = (k)=>k < .5 ? 2*k*k : 1 - ((-2*k + 2)**2)/2;
function go(k){ const [p, t] = V[k]; tween = { p0: cam.position.clone(), t0: ctr.target.clone(), p: new T.Vector3(...p), t: new T.Vector3(...t), s: performance.now() }; }
cam.position.set(...V.hero[0]); ctr.target.set(...V.hero[1]);

function size(){ const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false);
  cam.aspect = w/h; cam.fov = cam.aspect < 1.3 ? 2*Math.atan(Math.tan(12.5*Math.PI/180)*1.3/cam.aspect)*180/Math.PI : 25; cam.updateProjectionMatrix(); }
const ro = new ResizeObserver(size); ro.observe(view);
let spin = !matchMedia('(prefers-reduced-motion: reduce)').matches;
const sb = document.getElementById('rotary-spin'); sb?.setAttribute('aria-pressed', spin); ctr.autoRotate = spin;

// ---------- dialling: a queue of letters; each one winds the wheel to the stop, then it runs back ----------
// wind: eased, like a finger pulling; return: the governor's steady pace, braking softly at rest
const queue = []; let turn = null, wheelA = 0;
const WIND = (a)=>260 + a/(Math.PI*2)*620, BACK = (a)=>180 + a/(Math.PI*2)*1050, HOLD = 140;
function dialNext(now){
  if (turn || !queue.length) return;
  const ch = queue.shift();
  const i = LETTERS.indexOf(ch);
  if (i < 0){ turn = { pause: true, s: now, end: 420 }; return; }  // a space: a short breath between words
  const a = pullOf(i), w = WIND(a), b = BACK(a);
  turn = { a, s: now, w, b, end: w + HOLD + b };
}
function stepDial(now){
  dialNext(now);
  if (!turn) return;
  if (turn.pause){ if (now - turn.s >= turn.end) turn = null; return; }
  const t = now - turn.s;
  if (t < turn.w) wheelA = turn.a*ease(t/turn.w);
  else if (t < turn.w + HOLD) wheelA = turn.a;
  else if (t < turn.end){ const k = (t - turn.w - HOLD)/turn.b; wheelA = turn.a*(1 - (k < .9 ? k/.95 : .9/.95 + (1 - .9/.95)*(1 - (1 - (k - .9)/.1)**2))); }
  else { wheelA = 0; turn = null; }
  wheel.rotation.z = -wheelA;   // clockwise, seen from the front
}
// the message field: every new letter typed is dialled, in order
let said = '';
const clean = (s)=>s.toUpperCase().replace(/[^A-Z ]/g, '');
function sync(){
  const now = clean(field.value);
  if (now.startsWith(said)) for (const ch of now.slice(said.length)) queue.push(ch);
  said = now;
}
field.addEventListener('input', sync);
function dialLetter(ch){ field.value += ch; sync(); }
document.getElementById('rotary-clear').addEventListener('click', ()=>{ field.value = ''; said = ''; queue.length = 0; });

// ---------- pick up / hang up ----------
let liftGoal = 0, liftT = 0;
function poseHandset(){
  // after the user's sketch: the mouthpiece end swings up first and arcs over to the left, the
  // earpiece (cord) end stays low, so the handset comes up off the cradle tipped steeply, right end high
  const r = ease(Math.min(1, liftT/.7)), m = ease(Math.max(0, (liftT - .2)/.8));
  handset.position.set(-2.1*m, REST.y + 3.0*r, REST.z + 1.2*m);
  handset.rotation.set(.18*m, -.1*m, .62*r);
  buildCord();
}

let wasOff = false;
function loop(now){
  if (ROOT.hidden){ requestAnimationFrame(loop); return; }
  if (tween){ const k = Math.min(1, (now - tween.s)/700), e = ease(k);
    cam.position.lerpVectors(tween.p0, tween.p, e); ctr.target.lerpVectors(tween.t0, tween.t, e); if (k === 1) tween = null; }
  stepDial(now);
  if (liftT !== liftGoal){ liftT = liftGoal > liftT ? Math.min(liftGoal, liftT + 1/40) : Math.max(liftGoal, liftT - 1/40); poseHandset(); }
  const off = !!view.closest('.prod.offstage');
  if (off !== wasOff){ wasOff = off; if (off){ tween = null; cam.position.set(...V.shop[0]); ctr.target.set(...V.shop[1]); } }
  ctr.update(); renderer.render(scene, cam); requestAnimationFrame(loop);
}
size(); requestAnimationFrame(loop);

// ---------- buttons, and clicks on the model ----------
const press = (el, on)=>el.setAttribute('aria-pressed', on);
const liftBtn = document.getElementById('rotary-lift');
const setLift = (on)=>{ liftGoal = on ? 1 : 0; press(liftBtn, on); liftBtn.textContent = on ? 'Hang up' : 'Pick up'; };
liftBtn.addEventListener('click', ()=>setLift(!liftGoal));
ROOT.querySelectorAll('[data-v]').forEach(b=>b.addEventListener('click', ()=>{
  ROOT.querySelectorAll('[data-v]').forEach(x=>press(x, x === b)); go(b.dataset.v); }));
sb?.addEventListener('click', ()=>{ spin = !spin; ctr.autoRotate = spin; press(sb, spin); });

const ray = new T.Raycaster(), ptr = new T.Vector2(); let downAt = null;
const _l = new T.Vector3();
renderer.domElement.addEventListener('pointerdown', e=>{ downAt = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', e=>{
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5) return;
  const r = renderer.domElement.getBoundingClientRect(); ptr.set(((e.clientX - r.left)/r.width)*2 - 1, -((e.clientY - r.top)/r.height)*2 + 1);
  ray.setFromCamera(ptr, cam);
  const hit = ray.intersectObjects([dial, handset], true)[0];
  if (!hit) return;
  let o = hit.object; while (o && o !== dial && o !== handset) o = o.parent;
  if (o === handset){ setLift(!liftGoal); return; }
  // a click in the hole ring dials the letter nearest it (measured on the plate, which does not turn)
  dial.worldToLocal(_l.copy(hit.point));
  const rad = Math.hypot(_l.x, _l.y); if (rad < RH - .24 || rad > RH + .24) return;
  const a = Math.atan2(_l.y, _l.x) + wheelA;
  let best = -1, bd = 1e9;
  for (let i = 0; i < 26; i++){ const d = Math.abs(Math.atan2(Math.sin(a - angleOf(i)), Math.cos(a - angleOf(i)))); if (d < bd){ bd = d; best = i; } }
  if (bd < STEP*.6) dialLetter(LETTERS[best]);
});

// back to the default state after every tab change (see RESET_EVENT in useThree), with no easing
window.addEventListener('rtr-reset', (e)=>{
  setLift(false); liftT = 0; poseHandset();
  queue.length = 0; turn = null; wheelA = 0; wheel.rotation.z = 0; field.value = ''; said = '';
  if (tween) tween.s = -1e9;
  if (e.detail && e.detail.shop){ wasOff = true; tween = null; cam.position.set(...V.shop[0]); ctr.target.set(...V.shop[1]); }
});

// hooks for offline export
window.__rotary = { scene, model, cam, ctr, renderer, go, V, setLift, dialLetter, paintPlate };
}
