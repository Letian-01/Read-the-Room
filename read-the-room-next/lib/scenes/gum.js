// Tell Me! (RTR-OBJ-02): a pack of chewing gum that is an advent calendar. A clear flip-top case holds
// 24 sticks in foil, numbered 1 to 24 for the days of December, behind a white card printed "Tell Me Gum",
// after the user's reference image. Each stick has a short, fortune-cookie kind of good word printed on
// the gum itself. Click a stick and it is pulled up out of the pack, turned to face you, and its
// wrapper unfolds (silver foil outside, white paper inside) to show the gum and what it says.
// Units are inches; the pack stands on y = 0, its front (the card) faces +z.
import { pixelMat, matte } from './lowpoly';

export const GUM_DAYS = [
  'Good things take time, chew on that today.',
  'Someone is glad you exist. Today, that is plenty.',
  'You are doing better than you think.',
  'Small steps still count as steps.',
  'Your laugh is somebody’s favourite sound.',
  'Rest is part of the work.',
  'Be the friend today you would like to have.',
  'Kind words stick. Pass a few on.',
  'You do not have to have it all figured out.',
  'Something nice is on its way to you.',
  'Go easy. You are new at today, too.',
  'Your best is enough, even on slow days.',
  'Say yes to one small joy today.',
  'Someone you meet soon will make you smile.',
  'You have made it through every hard day so far.',
  'It is okay to take up space.',
  'Your patience is about to pay off.',
  'Every stick is a fresh start.',
  'Be proud of how far you have come.',
  'Call someone who makes you laugh.',
  'The longest night is where the light turns back.',
  'You make ordinary days better.',
  'Good news is headed your way.',
  'Tell someone what they mean to you.',
];

export function initGum(T){
const ROOT = document.getElementById('p-gum');
const view = document.getElementById('gum-view');
const FONT = '"RTR Burns", "TWK Burns", "Helvetica Neue", Helvetica, Arial, sans-serif';

// ---------- sizes ----------
const COLS = 6, ROWS = 4, N = COLS*ROWS;
const SW = .72, SL = 2.95, H2 = .045;                 // a wrapped stick: width, length, half its thickness
const GW = .66, GL = 2.82, GT = .07;                  // the gum inside
const PX = .8, PZ = .2, STEP = .5, BASE = .06;        // column and row pitch; each row back stands this much higher
const WALL = .05, CR = .14;                           // the case's wall and corner radius
const IW = COLS*PX + .06, ID = ROWS*PZ + .1;          // inside of the case
const OW = IW + 2*WALL, OD = ID + 2*WALL;
const BH = 2.3, LH = 2.32;                            // body and lid heights
const zRow = (r)=>ID/2 - .1 - r*PZ;                   // row 0 at the front
const xCol = (c)=>(c - (COLS - 1)/2)*PX;

// ---------- painted textures ----------
const canvas = (w, h)=>{ const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const rnd = (()=>{ let s = 7; return ()=>(s = (s*16807) % 2147483647)/2147483647; })();
function tex(c, rep){ const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8;
  if (rep){ t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1/rep, 1/rep); } return t; }

// foil: crumpled facets catching the light differently, a few creases (one tile = 1.5in)
const foilCan = canvas(512, 512);
{ const x = foilCan.getContext('2d'); x.fillStyle = '#c9cacb'; x.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 900; i++){ const cx = rnd()*512, cy = rnd()*512, r = 6 + rnd()*26, k = 185 + rnd()*55 | 0;
    x.fillStyle = `rgba(${k},${k},${k + 2},.35)`; x.beginPath();
    const n = 3 + (rnd()*3 | 0); for (let j = 0; j < n; j++){ const a = j/n*Math.PI*2 + rnd(); x.lineTo(cx + Math.cos(a)*r, cy + Math.sin(a)*r); }
    x.fill(); }
  for (let i = 0; i < 70; i++){ let px = rnd()*512, py = rnd()*512; x.beginPath(); x.moveTo(px, py);
    for (let j = 0; j < 4; j++){ px += (rnd() - .5)*90; py += (rnd() - .5)*90; x.lineTo(px, py); }
    x.strokeStyle = rnd() < .5 ? 'rgba(255,255,255,.35)' : 'rgba(90,90,95,.25)'; x.lineWidth = .8 + rnd()*1.2; x.stroke(); } }
const foilMap = tex(foilCan, 1.5);

// the paper lining: soft white with a fibre grain (one tile = 2in)
const paperCan = canvas(256, 256);
{ const x = paperCan.getContext('2d'); x.fillStyle = '#f3f2ee'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2500; i++){ const k = 220 + rnd()*35 | 0; x.fillStyle = `rgba(${k},${k},${k - 4},.25)`; x.fillRect(rnd()*256, rnd()*256, 1 + rnd()*3, 1); } }
const paperMap = tex(paperCan, 2);

// the numbers on the foil: one cell per day, 6 x 4
const NUM_W = 160, NUM_H = 200;
const numCan = canvas(NUM_W*COLS, NUM_H*ROWS), numMap = tex(numCan);
const numCell = (d)=>[(d % COLS)*NUM_W, Math.floor(d/COLS)*NUM_H];
function paintNumbers(){
  const x = numCan.getContext('2d'); x.clearRect(0, 0, numCan.width, numCan.height);
  x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#7b7c7e';
  for (let d = 0; d < N; d++){ const [cx, cy] = numCell(d); x.font = `90 ${d < 9 ? 112 : 100}px ${FONT}`; x.fillText(String(d + 1), cx + NUM_W/2, cy + NUM_H/2 + 4); }
  numMap.needsUpdate = true;
}

// the gum, the reference's way: chalky white, blue flecks, a diamond pattern pressed in, and the day's words
const GP = 560;                                       // px per inch
function paintGum(c, d){
  const x = c.getContext('2d'), w = c.width, h = c.height;
  x.fillStyle = '#f1efe8'; x.fillRect(0, 0, w, h);
  const r = (()=>{ let s = 31 + d*977; return ()=>(s = (s*16807) % 2147483647)/2147483647; })();
  for (let i = 0; i < 9000; i++){ const k = 222 + r()*30 | 0; x.fillStyle = `rgba(${k},${k},${k - 6},.5)`; x.fillRect(r()*w, r()*h, 2, 2); }
  x.strokeStyle = 'rgba(160,160,150,.22)'; x.lineWidth = 3;
  for (let u = -h; u < w + h; u += .34*GP){ x.beginPath(); x.moveTo(u, 0); x.lineTo(u + h, h); x.stroke(); x.beginPath(); x.moveTo(u + h, 0); x.lineTo(u, h); x.stroke(); }
  for (let i = 0; i < 70; i++){ x.fillStyle = `rgba(80,${150 + r()*40 | 0},${190 + r()*40 | 0},${.35 + r()*.4})`; x.beginPath(); x.arc(r()*w, r()*h, 2 + r()*4, 0, 7); x.fill(); }
  // the words, in as few lines as fit, as large as fit
  const words = GUM_DAYS[d].split(' '), maxW = w*.86;
  let size = 150, lines = [];
  for (; size > 40; size -= 4){
    x.font = `70 ${size}px ${FONT}`; lines = []; let line = '';
    for (const wd of words){ const t = line ? line + ' ' + wd : wd; if (x.measureText(t).width > maxW && line){ lines.push(line); line = wd; } else line = t; }
    lines.push(line);
    if (lines.length*size*1.12 < h*.8 && lines.length <= 3) break;
  }
  x.fillStyle = '#262626'; x.textAlign = 'center'; x.textBaseline = 'middle';
  lines.forEach((l, i)=>x.fillText(l, w/2, h/2 + (i - (lines.length - 1)/2)*size*1.12));
}
const gumMaps = [];
function gumMap(d){
  if (!gumMaps[d]){ const c = canvas(Math.round(GL*GP), Math.round(GW*GP)); paintGum(c, d); gumMaps[d] = tex(c); }
  return gumMaps[d];
}

// the card on the front of the case
const CARD_W = OW - .1, CARD_H = 1.7, CP = 300;
const cardCan = canvas(Math.round(CARD_W*CP), Math.round(CARD_H*CP)), cardMap = tex(cardCan);
function paintCard(){
  const x = cardCan.getContext('2d'), w = cardCan.width, h = cardCan.height;
  x.fillStyle = '#f6f6f4'; x.fillRect(0, 0, w, h);
  for (let i = 0; i < 6000; i++){ const k = 228 + rnd()*25 | 0; x.fillStyle = `rgba(${k},${k},${k},.3)`; x.fillRect(rnd()*w, rnd()*h, 2, 2); }
  x.fillStyle = '#1e1e1e'; x.textAlign = 'center'; x.textBaseline = 'alphabetic';
  x.font = `80 ${.42*CP}px ${FONT}`; x.fillText('Tell Me Gum', w*.56, h*.82);
  cardMap.needsUpdate = true;
}

function paintAll(){ paintNumbers(); paintCard(); gumMaps.forEach((t, d)=>{ if (t){ paintGum(t.image, d); t.needsUpdate = true; } }); }
paintAll();
new FontFace('RTR Burns', 'url(/fonts/TWKBurns-VariableUpright.ttf)', { weight: '10 210' }).load()
  .then(f=>{ document.fonts.add(f); paintAll(); }).catch(()=>{})
  .finally(()=>document.getElementById('gum-load')?.remove());

// ---------- materials (the studio layer gives each its physical twin by name, see studio.js) ----------
const G = { cell: 1/16, mid: 2, grad: .02 };
const CASE = pixelMat(T, { color: 0xeef3f6, ...G, transparent: true, opacity: .26, side: T.DoubleSide, depthWrite: false, name: 'GumCase' });
const FOIL = pixelMat(T, { color: 0xffffff, map: foilMap, ...G, name: 'GumFoil' });
const FOIL_BACK = pixelMat(T, { color: 0xffffff, map: foilMap, ...G, side: T.BackSide, name: 'GumFoil' });
const PAPER = pixelMat(T, { color: 0xffffff, map: paperMap, ...G, name: 'GumPaper' });
const INK = pixelMat(T, { color: 0xffffff, map: numMap, ...G, transparent: true, depthWrite: false, name: 'GumFoilInk' });
const GUM = matte(T, 0xf1efe8, G, { name: 'Gum' });
const CARD = pixelMat(T, { map: cardMap, ...G, name: 'GumLabel' });
const INSERT = matte(T, 0xf2f2f0, G, { name: 'GumInsert' });

// ---------- scene ----------
const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.outputEncoding = T.sRGBEncoding; renderer.setClearColor(new T.Color(0xffffff), 0);
view.prepend(renderer.domElement);
const scene = new T.Scene();
const cam = new T.PerspectiveCamera(30, 1, .3, 400);
const mesh = (geo, mat, name)=>{ const m = new T.Mesh(geo, mat); if (name) m.name = name; return m; };
const model = new T.Group(); model.name = 'TellMeGum'; scene.add(model);

// uvs in inches, projected along each face's normal, so the foil and paper grain keep their real size
function inchUV(g){
  const p = g.attributes.position, n = g.attributes.normal, uv = [];
  for (let i = 0; i < p.count; i++){
    const ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i)), az = Math.abs(n.getZ(i));
    if (az >= ax && az >= ay) uv.push(p.getX(i), p.getY(i)); else if (ax >= ay) uv.push(p.getZ(i), p.getY(i)); else uv.push(p.getX(i), p.getZ(i));
  }
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); return g;
}

// ---------- the clear case: a rounded box, open at the top, and a flip-top lid hinged along the back ----------
function rr(w, d, r){ const s = new T.Shape(), x = w/2, y = d/2;
  s.moveTo(-x + r, -y); s.lineTo(x - r, -y); s.quadraticCurveTo(x, -y, x, -y + r); s.lineTo(x, y - r); s.quadraticCurveTo(x, y, x - r, y);
  s.lineTo(-x + r, y); s.quadraticCurveTo(-x, y, -x, y - r); s.lineTo(-x, -y + r); s.quadraticCurveTo(-x, -y, -x + r, -y); return s; }
function ring(h){ const s = rr(OW, OD, CR); s.holes.push(rr(IW, ID, CR - WALL));
  const g = new T.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 10 }); g.rotateX(-Math.PI/2); return g; }
function slab(h){ const g = new T.ExtrudeGeometry(rr(OW, OD, CR), { depth: h, bevelEnabled: false, curveSegments: 10 }); g.rotateX(-Math.PI/2); return g; }
// the shapes are drawn in x, -z (rotateX turns shape y into -z), which is symmetric here
const body = new T.Group(); model.add(body);
body.add(mesh(ring(BH), CASE, 'GumCaseBody'));
body.add(mesh(slab(WALL), CASE, 'GumCaseBase'));
// the lid's hinge: the top back edge of the body
const hinge = new T.Group(); hinge.position.set(0, BH, -OD/2); model.add(hinge);
const lid = new T.Group(); lid.position.set(0, 0, OD/2); hinge.add(lid);
lid.add(mesh(ring(LH - WALL), CASE, 'GumCaseLid'));
{ const top = mesh(slab(WALL), CASE, 'GumCaseLidTop'); top.position.y = LH - WALL; lid.add(top); }
// a stepped white insert under the sticks, so each row back stands a little higher
for (let r = 1; r < ROWS; r++){
  const m = mesh(new T.BoxGeometry(IW - .02, BASE + r*STEP - WALL, PZ*.98), INSERT, 'GumInsert');
  m.position.set(0, WALL + (BASE + r*STEP - WALL)/2, zRow(r)); body.add(m);
}
// the card across the front, just outside the clear wall
{ const card = mesh(new T.PlaneGeometry(CARD_W, CARD_H), CARD, 'GumLabel'); card.position.set(0, .07 + CARD_H/2, OD/2 + .004); body.add(card);
  const back = mesh(new T.PlaneGeometry(CARD_W, CARD_H), INSERT, 'GumLabelBack'); back.rotation.y = Math.PI; back.position.copy(card.position); back.position.z -= .002; body.add(back); }

// ---------- a wrapped stick, as it sits in the pack: one foil box and its number ----------
const proxyGeo = inchUV(new T.BoxGeometry(SW, SL, 2*H2));
function numberGeo(d, w, h){
  const g = new T.PlaneGeometry(w, h), uv = g.attributes.uv, [cx, cy] = numCell(d);
  for (let i = 0; i < uv.count; i++){ uv.setXY(i, (cx + uv.getX(i)*NUM_W)/numCan.width, 1 - (cy + (1 - uv.getY(i))*NUM_H)/numCan.height); }
  return g;
}
const NUM_SIZE = [.6, .75], NUM_Y = SL/2 - .34;      // where the number sits: near the top of the foil

// ---------- the wrapper, unfolded on demand: a back panel with two long flaps and two end tucks ----------
// Each flap folds in two: a narrow wall up the stick's side, then the part that lies over the front.
// Laid flat, the wrapper is in the plane z = 0 of its group with the paper side up (+z) and the foil down.
// Each segment is drawn twice from one geometry: paper on its front face, foil on its back face.
const Z = new T.Vector3(0, 0, 1);
function panel(len, span, zig){
  // u runs out from the hinge (0 to len), v across it; the far edge can be serrated, like the reference's ends
  const s = new T.Shape(); s.moveTo(0, -span/2); s.lineTo(len, -span/2);
  if (zig){ const n = Math.round(span/.07); for (let i = 1; i <= n; i++) s.lineTo(len + (i % 2 ? .035 : 0), -span/2 + i/n*span); }
  else s.lineTo(len, span/2);
  s.lineTo(0, span/2); s.closePath();
  return new T.ShapeGeometry(s);
}
function seg(parent, dir, len, span, zig){
  const g = panel(len, span, zig), perp = new T.Vector3().crossVectors(Z, dir);
  g.applyMatrix4(new T.Matrix4().makeBasis(dir, perp, Z));
  const uv = g.attributes.uv, p = g.attributes.position; for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i), p.getY(i));
  const grp = new T.Group(); parent.add(grp);
  grp.add(mesh(g, PAPER, 'GumPaper')); grp.add(mesh(g, FOIL_BACK, 'GumFoil'));
  return grp;
}
// a flap: hinge at `at` on the back panel's edge, pointing out along dir; wall then cover
function flap(wrap, at, dir, span, wall, cover, zig){
  const axis = new T.Vector3().crossVectors(dir, Z).normalize();
  const h1 = new T.Group(); h1.position.copy(at); wrap.add(h1);
  seg(h1, dir, wall, span);
  const h2 = new T.Group(); h2.position.copy(dir).multiplyScalar(wall); h1.add(h2);
  const top = seg(h2, dir, cover, span, zig);
  return { h1, h2, top, axis, set(a1, a2){ h1.quaternion.setFromAxisAngle(axis, a1); h2.quaternion.setFromAxisAngle(axis, a2); } };
}
function buildRig(stick){
  const d = stick.d, rig = new T.Group(); stick.grp.add(rig);
  const wrap = new T.Group(); wrap.position.z = -H2; rig.add(wrap);
  const L = SL, W = SW, w2 = 2*H2;
  seg(wrap, new T.Vector3(1, 0, 0), W, L).position.x = -W/2;            // the back panel, paper up
  const V = (x, y)=>new T.Vector3(x, y, 0);
  // the ends fold first, so they tuck under the long flaps; the right flap goes on last, over the left
  const ends = [flap(wrap, V(0, L/2), V(0, 1), W, w2 - .008, .34, true), flap(wrap, V(0, -L/2), V(0, -1), W, w2 - .008, .34, true)];
  const left = flap(wrap, V(-W/2, 0), V(-1, 0), L, w2, W*.42);
  const right = flap(wrap, V(W/2, 0), V(1, 0), L, w2 + .006, W);
  // the day's number on the outside of the right flap, where it shows on the folded stick
  const num = mesh(numberGeo(d, ...NUM_SIZE), INK, 'GumFoilInk');
  num.rotation.y = Math.PI; num.position.set(W/2, NUM_Y, -.0015); right.top.add(num);
  // the gum, lying on the paper; its words on top
  const gum = mesh(new T.BoxGeometry(GW, GL, GT), GUM, 'Gum'); gum.position.z = -H2 + .004 + GT/2; rig.add(gum);
  const pm = pixelMat(T, { map: gumMap(d), tex: [GL*40, GW*40], ...G, name: 'GumPrint' });
  const print = mesh(new T.PlaneGeometry(GL, GW), pm, 'GumPrint'); print.geometry.rotateZ(Math.PI/2);
  print.position.z = gum.position.z + GT/2 + .0008; rig.add(print);
  stick.rig = { grp: rig, ends, left, right };
}

// ---------- the 24 sticks ----------
// day d (0 = Dec 1): front row left to right first, then each row behind it
const sticks = [];
for (let d = 0; d < N; d++){
  const c = d % COLS, r = Math.floor(d/COLS);
  const grp = new T.Group(); grp.name = 'GumStick' + (d + 1); grp.userData.day = d;
  const home = new T.Vector3(xCol(c), BASE + r*STEP + SL/2, zRow(r));
  grp.position.copy(home); model.add(grp);
  const proxy = new T.Group(); grp.add(proxy);
  proxy.add(mesh(proxyGeo, FOIL, 'GumFoil'));
  const num = mesh(numberGeo(d, ...NUM_SIZE), INK, 'GumFoilInk'); num.position.set(0, NUM_Y, H2 + .0015); proxy.add(num);
  sticks.push({ d, grp, proxy, home, p: 0, goal: 0, rig: null });
}

// ---------- pulling a stick out and unfolding it ----------
// p runs 0 (in the pack) to 1 (unwrapped, in front of the pack): up out of the pack, over to the front, then unfold
const SHOW = new T.Vector3(0, 5.5, 1.5);
const SHOW_Q = new T.Quaternion().setFromEuler(new T.Euler(-.18, 0, -Math.PI/2, 'XYZ'));
const CLEAR = BASE + (ROWS - 1)*STEP + SL + .25;      // the height the stick's bottom must clear: the tallest stick's top
const ease = (k)=>k < .5 ? 2*k*k : 1 - ((-2*k + 2)**2)/2;
const span = (p, a, b)=>Math.min(1, Math.max(0, (p - a)/(b - a)));
const _q = new T.Quaternion(), ID_Q = new T.Quaternion();
function place(s, now){
  const p = s.p, g = s.grp;
  const lift = ease(span(p, 0, .24)), fly = span(p, .24, .52);
  const up = s.home.clone(); up.y += lift*(CLEAR - (s.home.y - SL/2));
  if (fly <= 0){ g.position.copy(up); g.quaternion.copy(ID_Q); }
  else {
    // forward first, then down, so it passes over the front rows
    const fz = 1 - (1 - fly)**2.2, fy = fly**1.8, fx = ease(fly);
    g.position.set(up.x + (SHOW.x - up.x)*fx, up.y + (SHOW.y - up.y)*fy + Math.sin(fly*Math.PI)*.35, up.z + (SHOW.z - up.z)*fz);
    g.quaternion.copy(ID_Q).slerp(SHOW_Q, ease(fly));
  }
  if (p > .99) g.position.y += Math.sin(now/900 + s.d)*.03;
  // the wrapper: the right flap opens, then the left, then both ends; paper keeps a little of its curl
  const open = p > .52;
  if (open && !s.rig) buildRig(s);
  s.proxy.visible = !open;
  if (s.rig){
    s.rig.grp.visible = open;
    const R = Math.PI/2, fold = (f, k, curl)=>{ const a = ease(span(k, 0, .7)), b = ease(span(k, .3, 1)); f.set(R - (R - curl)*b, R - (R - curl*.6)*a); };
    fold(s.rig.right, span(p, .53, .72), .12);
    fold(s.rig.left, span(p, .66, .84), .1);
    s.rig.ends.forEach((e, i)=>fold(e, span(p, .8 + i*.04, .97 + i*.03), .16));
  }
}

let out = null, queued = null;        // the stick that is out (or on its way), and the next one asked for
const msg = document.getElementById('gum-msg');
function choose(d){
  if (lidOpen < 1) setLid(true);
  if (spin) sb.click();
  if (out && out.d === d && out.goal === 1){ putBack(); return; }
  if (msg) msg.textContent = `December ${d + 1}: ${GUM_DAYS[d]}`;
  if (out && out.d === d){ out.goal = 1; queued = null; }
  else if (out){ out.goal = 0; queued = sticks[d]; }
  else { out = sticks[d]; out.goal = 1; }
  go('read');
}
function putBack(){ if (out) out.goal = 0; queued = null; if (msg) msg.textContent = ''; go(viewKey()); }

// ---------- the lid ----------
let lidOpen = 1, lidGoal = 1;
const LID_OPEN = -1.8;              // swung back past upright, as in the reference
function setLid(on){ lidGoal = on ? 1 : 0; press(lidBtn, !on); lidBtn.textContent = on ? 'Close lid' : 'Open lid';
  if (!on) putBack(); }

// ---------- camera views + controls ----------
const ctr = new T.OrbitControls(cam, renderer.domElement);
ctr.enableDamping = true; ctr.minDistance = 4; ctr.maxDistance = 60; ctr.autoRotateSpeed = 1.4;
const V = {
  hero:  [[-4.6, 6.8, 14.6], [0, 2.4, .2]],
  front: [[0, 3.2, 18.5], [0, 2.2, .4]],
  side:  [[18, 4.2, 2], [0, 2.3, .4]],
  top:   [[0, 19, 4.5], [0, 2.2, 0]],
  shop:  [[-4.6, 6.8, 14.6], [0, 2.4, .2]],
  read:  [[0, 6.2, 14.2], [0, 3.7, .9]],
};
let tween = null;
const viewKey = ()=>ROOT.querySelector('[data-v][aria-pressed="true"]')?.dataset.v || 'hero';
function go(k){ const [p, t] = V[k]; tween = { p0: cam.position.clone(), t0: ctr.target.clone(), p: new T.Vector3(...p), t: new T.Vector3(...t), s: performance.now() }; }
cam.position.set(...V.hero[0]); ctr.target.set(...V.hero[1]);

function size(){ const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false);
  cam.aspect = w/h; cam.fov = cam.aspect < 1.3 ? 2*Math.atan(Math.tan(12.5*Math.PI/180)*1.3/cam.aspect)*180/Math.PI : 25; cam.updateProjectionMatrix(); }
const ro = new ResizeObserver(size); ro.observe(view);
let spin = !matchMedia('(prefers-reduced-motion: reduce)').matches;
const sb = document.getElementById('gum-spin'); sb.setAttribute('aria-pressed', spin); ctr.autoRotate = spin;

let wasOff = false, last = performance.now();
function loop(now){
  const dt = Math.min(.1, (now - last)/1000); last = now;
  if (ROOT.hidden){ requestAnimationFrame(loop); return; }
  if (tween){ const k = Math.min(1, (now - tween.s)/900), e = ease(k);
    cam.position.lerpVectors(tween.p0, tween.p, e); ctr.target.lerpVectors(tween.t0, tween.t, e); if (k === 1) tween = null; }
  // the lid swings, then the sticks move: out takes about 3.4s, back about 1.7s
  // it only shuts once every stick is home
  if (lidGoal > lidOpen || sticks.every(s=>s.p === 0)) lidOpen += Math.sign(lidGoal - lidOpen)*Math.min(Math.abs(lidGoal - lidOpen), dt/.7);
  hinge.rotation.x = LID_OPEN*ease(lidOpen);
  sticks.forEach(s=>{
    if (s.p !== s.goal){
      const rate = s.goal > s.p ? 1/3.4 : 1/1.7;
      // nothing comes out until the lid is up
      if (!(s.goal > s.p && lidOpen < 1)) s.p += Math.sign(s.goal - s.p)*Math.min(Math.abs(s.goal - s.p), dt*rate);
      if (s.p === 0 && s === out){ out = queued; queued = null; if (out) out.goal = 1; }
    }
    if (s.p > 0 || s.wasOut){ place(s, now); s.wasOut = s.p > 0; }
  });
  const off = !!view.closest('.prod.offstage');
  if (off !== wasOff){ wasOff = off; if (off){ tween = null; cam.position.set(...V.shop[0]); ctr.target.set(...V.shop[1]); } }
  ctr.update(); renderer.render(scene, cam); requestAnimationFrame(loop);
}
size(); requestAnimationFrame(loop);

// ---------- buttons, and clicks on the sticks ----------
const press = (el, on)=>el.setAttribute('aria-pressed', on);
const lidBtn = document.getElementById('gum-lid');
// today's stick, by the visitor's own calendar; outside December 1 to 24, the first
const today = ()=>{ const t = new Date(); return t.getMonth() === 11 && t.getDate() <= N ? t.getDate() - 1 : 0; };
document.getElementById('gum-today').addEventListener('click', ()=>choose(today()));
document.getElementById('gum-back').addEventListener('click', putBack);
lidBtn.addEventListener('click', ()=>setLid(lidGoal < 1));
ROOT.querySelectorAll('[data-v]').forEach(b=>b.addEventListener('click', ()=>{
  ROOT.querySelectorAll('[data-v]').forEach(x=>press(x, x === b)); go(b.dataset.v); }));
sb.addEventListener('click', ()=>{ spin = !spin; ctr.autoRotate = spin; press(sb, spin); });

const ray = new T.Raycaster(), ptr = new T.Vector2(); let downAt = null;
const stickAt = (e)=>{
  const r = renderer.domElement.getBoundingClientRect(); ptr.set(((e.clientX - r.left)/r.width)*2 - 1, -((e.clientY - r.top)/r.height)*2 + 1);
  ray.setFromCamera(ptr, cam);
  const hit = ray.intersectObjects(sticks.map(s=>s.grp), true)[0];
  if (!hit) return null;
  let o = hit.object; while (o && o.userData.day === undefined) o = o.parent;
  return o ? sticks[o.userData.day] : null;
};
renderer.domElement.addEventListener('pointerdown', e=>{ downAt = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', e=>{
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5) return;
  if (lidGoal < 1){ const r = renderer.domElement.getBoundingClientRect(); ptr.set(((e.clientX - r.left)/r.width)*2 - 1, -((e.clientY - r.top)/r.height)*2 + 1);
    ray.setFromCamera(ptr, cam); if (ray.intersectObject(model, true)[0]) setLid(true); return; }
  const s = stickAt(e); if (s) choose(s.d);
});
renderer.domElement.addEventListener('pointermove', e=>{
  if (e.buttons) return; renderer.domElement.style.cursor = stickAt(e) ? 'pointer' : '';
});

// back to the default state after every tab change (see RESET_EVENT in useThree), with no easing
window.addEventListener('rtr-reset', (e)=>{
  sticks.forEach(s=>{ s.p = s.goal = 0; place(s, 0); s.wasOut = false; });
  out = queued = null; if (msg) msg.textContent = '';
  lidGoal = lidOpen = 1; press(lidBtn, false); lidBtn.textContent = 'Close lid'; hinge.rotation.x = LID_OPEN;
  if (tween) tween.s = -1e9;
  if (e.detail && e.detail.shop){ wasOff = true; tween = null; cam.position.set(...V.shop[0]); ctr.target.set(...V.shop[1]); }
});
hinge.rotation.x = LID_OPEN;

// hooks for offline export
window.__gum = { scene, model, cam, ctr, renderer, go, V, choose, putBack, setLid, sticks };
}
