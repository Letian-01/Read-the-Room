// Please Hold Mug (RTR-KIT-02, "Please hold. Your call is important to us."): a white glazed ceramic
// mug with a comfortable loop handle but no flat bottom. The body is a cone that tapers to a rounded
// point, so it can't stand: it has to be held. It is printed "Please hold." with "Your drink is
// important to us" underneath, after the user's reference image.
// Let go of it and it tips over onto its side and rocks about its point; hold it and it comes back up.
// Hold music plays a little looping tune through a phone-line filter while the mug sways to it.
// Units are inches; the mug's axis is y, its point at y = 0, the print faces +z and the handle +x.
import { pixelMat, matte } from './lowpoly';
import { LOWMEM } from './lowmem';

export function initMug(T) {
const ROOT = document.getElementById('p-mug');
const view = document.getElementById('mug-view');

// ---------- the body's profile: a straight cone from a rounded point up to a rolled rim ----------
const H = 5, R = 2.75, RHO = .4, WALL = .18;                 // height, rim radius, the point's radius, wall thickness
// the cone's half angle, so a cone tangent to the point's sphere (centre at y = RHO) reaches radius R at height H
let lo = .05, hi = 1.2; for (let i = 0; i < 60; i++){ const m = (lo + hi)/2; ((H - RHO + RHO/Math.sin(m))*Math.tan(m) < R ? lo = m : hi = m); }
const A = (lo + hi)/2;
const SA = Math.sin(A), CA = Math.cos(A), TA = Math.tan(A);
const APEX = RHO - RHO/SA;                                 // where the outer cone's sides would meet, below the point
const rAt = (y)=>(y - APEX)*TA;                            // the outer wall's radius at height y
const RIM = H - .08, WX = WALL/CA;                         // the rim's height, the wall's width measured across
const profile = [];
// up the outer wall: round the point, then straight to the rim
for (let i = 0; i <= 16; i++){ const a = -Math.PI/2 + i/16*(Math.PI/2 - A); profile.push(new T.Vector2(RHO*Math.cos(a), RHO + RHO*Math.sin(a))); }
for (let i = 1; i <= 24; i++){ const y = RHO - RHO*SA + i/24*(RIM - (RHO - RHO*SA)); profile.push(new T.Vector2(rAt(y), y)); }
// over the rolled rim, a half round
const rc = rAt(RIM) - WX/2;
for (let i = 1; i < 16; i++){ const a = i/16*Math.PI; profile.push(new T.Vector2(rc + WX/2*Math.cos(a), RIM + WX/2*.9*Math.sin(a))); }
// down the inside, which follows the outside a wall's thickness in, to a rounded bottom
const RI = RHO - WALL, rIn = (y)=>rAt(y) - WX;
for (let i = 0; i <= 24; i++){ const y = RIM - i/24*(RIM - (RHO - RI*SA)); profile.push(new T.Vector2(rIn(y), y)); }
for (let i = 1; i <= 12; i++){ const a = -A - i/12*(Math.PI/2 - A); profile.push(new T.Vector2(Math.max(0, RI*Math.cos(a)), RHO + RI*Math.sin(a))); }

// ---------- the print: drawn flat on the cone unrolled, so its letters sit undistorted on the curved wall ----------
// A point on the wall at slant distance s from the apex and angle phi round the axis unrolls to
// s * (sin(phi*SA), cos(phi*SA)). The lines of text follow the wall's level circles, which unroll to arcs round the apex.
const FONT = '"RTR Myriad", "Myriad Pro", Helvetica, Arial, sans-serif';
const PY0 = 1.6, PY1 = 3.95, PHI = 1.75;                    // the printed patch: heights, and half its angle round the front
const slant = (y)=>(y - APEX)/CA;
const S0 = slant(PY0), S1 = slant(PY1), TH = PHI*SA;
const UX = S1*Math.sin(TH), UY0 = S0*Math.cos(TH), UY1 = S1;   // the patch's box in the unrolled plane
const K = LOWMEM ? 150 : 900;                              // canvas px per inch (a sixth on phones, where the print is at most 1024 px: in full it is a 6312 x 2980 canvas)
const PW = Math.ceil(2*UX*K), PH = Math.ceil((UY1 - UY0)*K);
const PCan = document.createElement('canvas'); PCan.width = PW; PCan.height = PH;
const printMap = new T.CanvasTexture(PCan); printMap.encoding = T.sRGBEncoding; printMap.anisotropy = 8;
const toCanvas = (s, th)=>[(s*Math.sin(th) + UX)*K, (UY1 - s*Math.cos(th))*K];
// Write a line along the level circle round the wall, letter by letter, sized so it runs from arc length a to b
// (inches round the wall from the front, + toward the handle), as measured off the reference image.
// yMid is the height of the line's middle; rise is how far its baseline sits under that, in ems.
// bold thickens Myriad Pro Regular's strokes by that many ems, for the heavy first line.
function arcText(x, str, yMid, a, b, rise, bold = 0){
  x.font = `400 ${K}px ${FONT}`;
  const em = [...str].map(ch=>x.measureText(ch).width/K);
  const size = (b - a)/em.reduce((p, q)=>p + q, 0);       // inches per em, so the line spans a to b
  const s = slant(yMid - rise*size);
  x.font = `400 ${Math.round(size*K)}px ${FONT}`;
  x.lineWidth = bold*size*K; x.lineJoin = 'round'; x.strokeStyle = x.fillStyle;
  let at = a;
  [...str].forEach((ch, i)=>{
    const w = em[i]*size, th = (at + w/2)/(s*SA), [cx, cy] = toCanvas(s, th*SA);
    x.save(); x.translate(cx, cy); x.rotate(th*SA); x.fillText(ch, 0, 0); if (bold) x.strokeText(ch, 0, 0); x.restore();
    at += w;
  });
}
function paintPrint(){
  const x = PCan.getContext('2d');
  x.clearRect(0, 0, PW, PH);
  x.fillStyle = '#232323'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  arcText(x, 'Please hold.', 3.3, -1.62, 1.62, .33, .09);
  arcText(x, 'Your drink is important to us', 2.74, -1.64, 1.68, .25);
  printMap.needsUpdate = true;
}
paintPrint();
new FontFace('RTR Myriad', 'url(/fonts/MyriadPro-Regular.otf)').load()
  .then(f=>{ document.fonts.add(f); paintPrint(); }).catch(()=>{})
  .finally(()=>document.getElementById('mug-load')?.remove());

// the printed patch: the outer wall a hair proud of the glaze, with uvs from the unrolled plane
function printGeometry(){
  const nu = 72, nv = 24, pos = [], uv = [], idx = [], lift = .006;
  for (let j = 0; j <= nv; j++){
    const y = PY0 + j/nv*(PY1 - PY0), r = rAt(y) + lift*CA, yy = y - lift*SA, s = slant(y);
    for (let i = 0; i <= nu; i++){
      const phi = -PHI + i/nu*2*PHI, [cx, cy] = toCanvas(s, phi*SA);
      pos.push(Math.sin(phi)*r, yy, Math.cos(phi)*r); uv.push(cx/PW, 1 - cy/PH);
    }
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++){
    const a = j*(nu + 1) + i, b = a + 1, c = a + nu + 2, d = a + nu + 1; idx.push(a, b, c, a, c, d); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

// ---------- materials (the studio layer gives each its physical twin by name, see studio.js) ----------
const GLAZE = matte(T, 0xf6f5f1, { cell: 1/16, mid: 2.5, grad: .02 }, { name: 'MugGlaze' });
const PRINT = pixelMat(T, { map: printMap, transparent: true, depthWrite: false, tex: [PW/12, PH/12], lo: .55, name: 'MugPrint' });

// ---------- scene ----------
const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.outputEncoding = T.sRGBEncoding; renderer.setClearColor(new T.Color(0xffffff), 0);
view.prepend(renderer.domElement);
const scene = new T.Scene();
const cam = new T.PerspectiveCamera(30, 1, .3, 400);
const mesh = (geo, mat, name)=>{ const m = new T.Mesh(geo, mat); if (name) m.name = name; return m; };
// yaw (rocking about its point on the table) > tilt (falling over) > the mug itself
const model = new T.Group(); model.name = 'PleaseHoldMug'; scene.add(model);
const tilt = new T.Group(); model.add(tilt);
const mug = new T.Group(); tilt.add(mug);
const body = mesh(new T.LatheGeometry(profile, 160), GLAZE, 'MugBody'); mug.add(body);
const print = mesh(printGeometry(), PRINT, 'MugPrint'); print.renderOrder = 1; print.userData.noShadow = true; mug.add(print);

// ---------- the handle: a round loop off the +x side, even and round in section, after the reference ----------
// It leaves the wall just under the rim, rises a little, rounds over and comes down roughly along the wall,
// then turns back in to meet the cone at a slant about 2.3in lower. The path is laid out in the wall's own frame:
// u up the wall from the lower join, v out from it (leaning a touch upward, as the reference's handle does).
{ const T2 = new T.Vector2(SA, CA);                                   // up the wall
  const OUT = new T.Vector2(CA, -SA).addScaledVector(T2, .06).normalize();
  const HS = .78, TOPY = 1.85 + 2.98*CA;                     // the loop's scale; the top join stays just under the rim
  const YB = TOPY - 2.98*HS*CA, base = new T.Vector2(rAt(YB), YB);
  const at = (u, v)=>{ const p = base.clone().addScaledVector(T2, u*HS).addScaledVector(OUT, v*HS); return new T.Vector3(p.x, p.y, 0); };
  const curve = new T.CatmullRomCurve3([
    [2.98, -.12], [3.06, .25], [3.14, .6], [3.13, .95], [2.98, 1.35], [2.66, 1.64], [2.18, 1.76],
    [1.64, 1.68], [1.1, 1.45], [.68, 1.08], [.34, .62], [.08, .18], [-.02, -.12],
  ].map(([u, v])=>at(u, v)), false, 'centripetal');
  const len = curve.getLength();
  const nS = 220, nR = 40, pos = [], idx = [];
  const P = new T.Vector3(), Tg = new T.Vector3(), Nm = new T.Vector3(), Z = new T.Vector3(0, 0, 1);
  for (let i = 0; i <= nS; i++){
    const t = i/nS; curve.getPointAt(t, P); curve.getTangentAt(t, Tg); Nm.crossVectors(Z, Tg).normalize();
    // a round section .34in across all the way round, with only a small fillet where it meets the wall
    const e = Math.min(t, 1 - t)*len, rr = .17*(1 + .4*Math.max(0, 1 - e/.4)**2);
    for (let k = 0; k <= nR; k++){ const q = k/nR*Math.PI*2;
      pos.push(P.x + Nm.x*Math.cos(q)*rr, P.y + Nm.y*Math.cos(q)*rr, Math.sin(q)*rr); }
  }
  for (let i = 0; i < nS; i++) for (let k = 0; k < nR; k++){
    const a = i*(nR + 1) + k, b = a + nR + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  // keep the sides facing out
  const n0 = new T.Vector3().fromBufferAttribute(g.attributes.normal, nR*0 + 0), p0 = new T.Vector3().fromBufferAttribute(g.attributes.position, 0);
  curve.getPointAt(0, P); if (n0.dot(p0.sub(P)) < 0){ for (let i = 0; i < idx.length; i += 3){ const s = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = s; } g.setIndex(idx); g.computeVertexNormals(); }
  mug.add(mesh(g, GLAZE, 'MugHandle')); }

// ---------- holding and letting go ----------
// The tilt is about z: positive leans the rim toward -x, away from the handle. Lying down, the -x side of
// the cone rests along the table, handle up. The lowest point is either on the rounded point or on the rim.
const LIE = Math.PI/2 - A, HELD_TILT = .26, HOVER = .9;
function lowest(th){
  const c = Math.cos(th), s = Math.sin(th);
  const ySphere = RHO*c - RHO;                              // the point's sphere centre (0, RHO) turned, less its radius
  const rx = -R, ry = H; const yRim = rx*s + ry*c;          // the rim's far -x edge turned
  return Math.min(ySphere, yRim);
}
let held = true, holdT = 1;            // holdT eases 1 (in hand) to 0 (on the table)
let fallAt = -1e9, music = false;
const ease = (k)=>k < .5 ? 2*k*k : 1 - ((-2*k + 2)**2)/2;
function pose(now){
  const sway = music && held ? Math.sin(now/1000*Math.PI*2*(96/60)/2) : 0;      // to the music's beat, two beats a sway
  const bob = Math.sin(now/1400)*.05;
  const h = ease(holdT);
  let th, yaw = 0;
  if (held || holdT > 0 && holdT < 1){
    th = HELD_TILT + sway*.05 + (LIE - HELD_TILT)*(1 - h);
  }
  if (!held){
    // it tips over, faster and faster, gives a little bounce, then rocks round its point until it settles
    const t = (now - fallAt)/1000, T1 = .42;
    if (t < T1){ const k = t/T1; th = HELD_TILT + (LIE - HELD_TILT)*k*k; }
    else { const u = t - T1; th = LIE - .09*Math.exp(-u*7)*Math.abs(Math.sin(u*16)); yaw = .22*Math.exp(-u*1.5)*Math.sin(u*4.4); }
  }
  tilt.rotation.z = th;
  // in hand it floats a little above the table; on the table it rests on it
  const lift = -lowest(th) + (held ? (HOVER + bob)*h : 0);
  tilt.position.y = lift;
  model.rotation.y = yaw;
}

// ---------- hold music: a small original tune, played through a phone line's narrow band ----------
let actx = null, bus = null, timer = null, nextAt = 0, step = 0;
// the tune, in semitones from A4 (null is a rest), one per eighth note at 96 bpm; the bass under it per bar
const TUNE = [3, 7, 10, 15, 14, 10, 7, null,  5, 8, 12, 17, 15, 12, 8, null,  3, 7, 10, 15, 17, 15, 14, 10,  12, 10, 8, 7, 5, null, 3, null];
const BASS = [-21, -16, -21, -14];
const EIGHTH = 60/96/2;
function note(semi, at, len, gain, type){
  const o = actx.createOscillator(), g = actx.createGain();
  o.type = type; o.frequency.value = 440*2**(semi/12);
  g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(gain, at + .015); g.gain.exponentialRampToValueAtTime(gain*.35, at + len*.6); g.gain.exponentialRampToValueAtTime(.0001, at + len);
  o.connect(g).connect(bus); o.start(at); o.stop(at + len + .05);
}
function schedule(){
  while (nextAt < actx.currentTime + .25){
    const i = step % TUNE.length;
    if (TUNE[i] !== null) note(TUNE[i], nextAt, EIGHTH*1.6, .16, 'triangle');
    if (i % 8 === 0) note(BASS[(i/8) % 4], nextAt, EIGHTH*7, .12, 'sine');
    if (i % 2 === 0) note(BASS[Math.floor(i/8) % 4] + 19, nextAt, EIGHTH*.9, .045, 'sine');
    nextAt += EIGHTH; step++;
  }
}
function setMusic(on){
  music = on; press(musicBtn, on);
  if (on){
    if (!actx){
      actx = new (window.AudioContext || window.webkitAudioContext)();
      // a telephone line: 300 to 3400 Hz, a little crunch
      const hp = actx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 320;
      const lp = actx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 3200; lp.Q.value = 2;
      const sh = actx.createWaveShaper(), c = new Float32Array(256); for (let i = 0; i < 256; i++){ const v = i/128 - 1; c[i] = Math.tanh(v*1.6); } sh.curve = c;
      const out = actx.createGain(); out.gain.value = .7;
      bus = actx.createGain(); bus.connect(hp).connect(lp).connect(sh).connect(out).connect(actx.destination);
    }
    actx.resume(); nextAt = actx.currentTime + .05; step = 0; schedule(); clearInterval(timer); timer = setInterval(schedule, 100);
  } else {
    clearInterval(timer); timer = null;
    if (actx) actx.suspend();
  }
}

// ---------- camera views + controls ----------
const ctr = new T.OrbitControls(cam, renderer.domElement);
ctr.enableDamping = true; ctr.minDistance = 5; ctr.maxDistance = 70; ctr.autoRotateSpeed = 1.4;
const V = {
  hero:  [[2.5, 9.6, 18.4], [0, 3.2, 0]],
  front: [[0, 4.2, 20], [0, 3.4, 0]],
  side:  [[20, 4.6, 1.5], [1.2, 3.4, 0]],
  top:   [[-1.5, 19, 4.5], [-.6, 3.6, 0]],
  shop:  [[2.5, 9.6, 18.4], [0, 3.2, 0]],
};
// lying down, the mug's middle moves off to the side and down: the camera follows it there, so it stays framed
const middle = (th, hover)=>{ tilt.rotation.z = th; tilt.position.y = -lowest(th) + hover; model.updateMatrixWorld(true);
  return new T.Box3().setFromObject(mug).getCenter(new T.Vector3()); };
const DOWN = middle(LIE, 0).sub(middle(HELD_TILT, HOVER));
const shift = new T.Vector3(), want = new T.Vector3(), _d = new T.Vector3();
let tween = null;
function go(k){ const [p, t] = V[k]; tween = { p0: cam.position.clone(), t0: ctr.target.clone(), p: new T.Vector3(...p).add(shift), t: new T.Vector3(...t).add(shift), s: performance.now() }; }
function follow(){
  want.copy(DOWN).multiplyScalar(1 - ease(holdT));
  _d.subVectors(want, shift).multiplyScalar(held ? 1 : .06); if (_d.lengthSq() < 1e-8) return;
  shift.add(_d); cam.position.add(_d); ctr.target.add(_d);
  if (tween){ tween.p0.add(_d); tween.t0.add(_d); tween.p.add(_d); tween.t.add(_d); }
}
cam.position.set(...V.hero[0]); ctr.target.set(...V.hero[1]);

function size(){ const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false);
  cam.aspect = w/h; cam.fov = cam.aspect < 1.3 ? 2*Math.atan(Math.tan(12.5*Math.PI/180)*1.3/cam.aspect)*180/Math.PI : 25; cam.updateProjectionMatrix(); }
const ro = new ResizeObserver(size); ro.observe(view);
let spin = !matchMedia('(prefers-reduced-motion: reduce)').matches;
const sb = document.getElementById('mug-spin'); sb?.setAttribute('aria-pressed', spin); ctr.autoRotate = spin;

let wasOff = false;
function loop(now){
  if (ROOT.hidden){ if (music) setMusic(false); requestAnimationFrame(loop); return; }
  if (tween){ const k = Math.min(1, (now - tween.s)/700), e = ease(k);
    cam.position.lerpVectors(tween.p0, tween.p, e); ctr.target.lerpVectors(tween.t0, tween.t, e); if (k === 1) tween = null; }
  if (held && holdT < 1) holdT = Math.min(1, holdT + 1/45);
  pose(now); follow();
  const off = !!view.closest('.prod.offstage');
  if (off !== wasOff){ wasOff = off; if (off){ tween = null; cam.position.set(...V.shop[0]); ctr.target.set(...V.shop[1]); } }
  ctr.update(); renderer.render(scene, cam); requestAnimationFrame(loop);
}
size(); pose(performance.now()); requestAnimationFrame(loop);

// ---------- buttons, and clicks on the mug ----------
const press = (el, on)=>el.setAttribute('aria-pressed', on);
const holdBtn = document.getElementById('mug-hold'), musicBtn = document.getElementById('mug-music');
function setHeld(on){
  if (on === held) return;
  held = on; press(holdBtn, !on); holdBtn.textContent = on ? 'Let go' : 'Pick up';
  if (!on){ fallAt = performance.now(); holdT = 0; }
  else holdT = 0;            // from lying down, it eases back up into the hand
}
holdBtn.addEventListener('click', ()=>setHeld(!held));
musicBtn.addEventListener('click', ()=>setMusic(!music));
ROOT.querySelectorAll('[data-v]').forEach(b=>b.addEventListener('click', ()=>{
  ROOT.querySelectorAll('[data-v]').forEach(x=>press(x, x === b)); go(b.dataset.v); }));
sb?.addEventListener('click', ()=>{ spin = !spin; ctr.autoRotate = spin; press(sb, spin); });

const ray = new T.Raycaster(), ptr = new T.Vector2(); let downAt = null;
renderer.domElement.addEventListener('pointerdown', e=>{ downAt = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', e=>{
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5) return;
  const r = renderer.domElement.getBoundingClientRect(); ptr.set(((e.clientX - r.left)/r.width)*2 - 1, -((e.clientY - r.top)/r.height)*2 + 1);
  ray.setFromCamera(ptr, cam);
  if (ray.intersectObject(mug, true)[0]) setHeld(!held);
});

// back to the default state after every tab change (see RESET_EVENT in useThree), with no easing
window.addEventListener('rtr-reset', (e)=>{
  setMusic(false); setHeld(true); holdT = 1; pose(performance.now()); follow();
  if (tween) tween.s = -1e9;
  if (e.detail && e.detail.shop){ wasOff = true; tween = null; cam.position.set(...V.shop[0]); ctr.target.set(...V.shop[1]); }
});

// hooks for offline export
window.__mug = { scene, model, cam, ctr, renderer, go, V, setHeld, setMusic, paintPrint };
}
