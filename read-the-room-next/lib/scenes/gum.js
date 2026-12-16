// Tell Me! (RTR-OBJ-02): a pack of chewing gum that is an advent calendar. A clear flip-top case holds
// 24 sticks in foil, numbered 1 to 24 for the days of December, behind a white card printed "Tell Me Gum",
// after the user's reference image. Each stick has a short, fortune-cookie kind of good word printed on
// the gum itself. Click a stick and it is pulled up out of the pack, turned to face you, and its
// wrapper unfolds (silver foil outside, white paper inside) to show the gum and what it says.
// Units are inches; the pack stands on y = 0, its front (the card) faces +z.
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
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
const FONT = '"RTR Myriad", "Myriad Pro", "Helvetica Neue", Helvetica, Arial, sans-serif';

// ---------- sizes ----------
const COLS = 6, ROWS = 4, N = COLS*ROWS;
const SW = .72, SL = 2.95, H2 = .045;                 // a wrapped stick: width, length, half its thickness
const GW = .66, GL = 2.82, GT = .07;                  // the gum inside
const PX = .8, PZ = .2, STEP = 0, BASE = .06;          // column and row pitch; every row stands at the same height, as in the reference
const WALL = .05, CR = .14;                           // the case's wall and corner radius
const IW = COLS*PX + .06, ID = ROWS*PZ + .1;          // inside of the case
const OW = IW + 2*WALL, OD = ID + 2*WALL;
const BH = 2.3, LH = .98;                             // body and lid heights
const zRow = (r)=>ID/2 - .1 - r*PZ;                   // row 0 at the front
const xCol = (c)=>(c - (COLS - 1)/2)*PX;

// ---------- painted textures ----------
const canvas = (w, h)=>{ const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const rnd = (()=>{ let s = 7; return ()=>(s = (s*16807) % 2147483647)/2147483647; })();
function tex(c, rep){ const t = new T.CanvasTexture(c); t.encoding = T.sRGBEncoding; t.anisotropy = 8;
  if (rep){ t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(1/rep, 1/rep); } return t; }

// foil, two sides (both made by scripts/gum-foil.mjs, 2400 x 600, each a view of the shut stick; across runs
// its length from its bottom end, down runs its width; a bump map of each one's emboss gives the foil relief):
// - the back, where the wrapper is folded: public/textures/gum-foil.jpg, with the zig-zag seam and the end tucks;
// - the front, the smooth back panel of the sheet turned outward: gum-foil-front.jpg, plain foil that each
//   stick gets its own copy of, with only its day's number, foil-stamped (see paintFront).
const FOIL_W = 1024, FOIL_H = 256, AUX_W = 512, AUX_H = 128;
const foilFolds = new T.TextureLoader().load('/textures/gum-foil.jpg'); foilFolds.encoding = T.sRGBEncoding; foilFolds.anisotropy = 8;
const foilBump = new T.TextureLoader().load('/textures/gum-foil-bump.jpg');
const load = (src)=>{ const i = new Image(); i.onload = ()=>{ if (frontImg.complete && bumpImg.complete) paintFoils(); }; i.src = src; return i; };
const linTex = (c)=>{ const t = new T.CanvasTexture(c); t.anisotropy = 8; return t; };
// per stick: its colour, its bump (the foil's grain, with the number pressed in smooth), and its roughness (g) and
// metalness (b): the stamped number is a mirror-bright, smooth, fully metal foil; the wrapper's foil around it is duller
const fronts = Array.from({ length: N }, ()=>({ map: tex(canvas(FOIL_W, FOIL_H)), bump: linTex(canvas(AUX_W, AUX_H)), rm: linTex(canvas(AUX_W, AUX_H)) }));
// the number, laid out upright (UP_W x UP_H is the stick's width x length) and then turned onto the textures,
// whose right end is the stick's top. Only the top ~420px shows above the pack's card, so it sits there.
const UP_W = FOIL_H, UP_H = FOIL_W;
const upCan = canvas(UP_W, UP_H), tint = canvas(UP_W, UP_H);
// draw the number's shape onto a texture of w x h in one colour, optionally softened
function stamp(x, w, h, col, blur = 0){
  const t = tint.getContext('2d'); t.globalCompositeOperation = 'source-over'; t.clearRect(0, 0, UP_W, UP_H); t.drawImage(upCan, 0, 0);
  t.globalCompositeOperation = 'source-in'; t.fillStyle = col; t.fillRect(0, 0, UP_W, UP_H);
  x.save(); x.setTransform(0, h/UP_W, -w/UP_H, 0, w, 0); if (blur) x.filter = `blur(${blur}px)`; x.drawImage(tint, 0, 0); x.restore();
}
function paintFront(d){
  const f = fronts[d], ready = frontImg.complete && frontImg.naturalWidth && bumpImg.complete && bumpImg.naturalWidth;
  const u = upCan.getContext('2d');
  u.clearRect(0, 0, UP_W, UP_H); u.textAlign = 'center'; u.textBaseline = 'alphabetic'; u.fillStyle = '#fff';
  u.font = `400 ${d < 9 ? 250 : 200}px ${FONT}`; if ('letterSpacing' in u) u.letterSpacing = (d < 9 ? 0 : -6) + 'px';
  u.fillText(String(d + 1), UP_W/2 + (d < 9 ? 0 : -3), 330); if ('letterSpacing' in u) u.letterSpacing = '0px';
  // colour: bright silver; the foil's own colour is what a metal reflects
  const c = f.map.image.getContext('2d');
  if (ready) c.drawImage(frontImg, 0, 0, FOIL_W, FOIL_H); else { c.fillStyle = '#c4c5c8'; c.fillRect(0, 0, FOIL_W, FOIL_H); }
  // the die's edge leaves a fine shadow round the stamping, then the mirror-bright foil itself
  stamp(c, FOIL_W, FOIL_H, 'rgba(48,50,56,.7)', 3.5);
  stamp(c, FOIL_W, FOIL_H, '#f2f3f6');
  // bump: a soft raised rim where the die pressed, and the number itself sunk in and dead flat
  const b = f.bump.image.getContext('2d');
  if (ready) b.drawImage(bumpImg, 0, 0, AUX_W, AUX_H); else { b.fillStyle = '#808080'; b.fillRect(0, 0, AUX_W, AUX_H); }
  stamp(b, AUX_W, AUX_H, '#b4b4b4', 2.5); stamp(b, AUX_W, AUX_H, '#5a5a5a');
  // roughness (g) and metalness (b)
  const r = f.rm.image.getContext('2d'); r.fillStyle = 'rgb(0,255,140)'; r.fillRect(0, 0, AUX_W, AUX_H);
  stamp(r, AUX_W, AUX_H, 'rgb(0,30,255)');
  f.map.needsUpdate = f.bump.needsUpdate = f.rm.needsUpdate = true;
}
function paintFoils(){ for (let d = 0; d < N; d++) paintFront(d); }
const frontImg = load('/textures/gum-foil-front.jpg'), bumpImg = load('/textures/gum-foil-front-bump.jpg');

// the paper lining: soft white with a fibre grain (one tile = 2in)
const paperCan = canvas(256, 256);
{ const x = paperCan.getContext('2d'); x.fillStyle = '#f3f2ee'; x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2500; i++){ const k = 220 + rnd()*35 | 0; x.fillStyle = `rgba(${k},${k},${k - 4},.25)`; x.fillRect(rnd()*256, rnd()*256, 1 + rnd()*3, 1); } }
const paperMap = tex(paperCan, 2);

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
    x.font = `400 ${size}px ${FONT}`; lines = []; let line = '';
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
  x.font = `400 ${.42*CP}px ${FONT}`; x.fillText('Tell Me Gum', w*.56, h*.82);
  cardMap.needsUpdate = true;
}

function paintAll(){ paintFoils(); paintCard(); gumMaps.forEach((t, d)=>{ if (t){ paintGum(t.image, d); t.needsUpdate = true; } }); }
paintAll();
new FontFace('RTR Myriad', 'url(/fonts/MyriadPro-Regular.otf)').load()
  .then(f=>{ document.fonts.add(f); paintAll(); }).catch(()=>{})
  .finally(()=>document.getElementById('gum-load')?.remove());

// ---------- materials (the studio layer gives each its physical twin by name, see studio.js) ----------
const G = { cell: 1/16, mid: 2, grad: .02 };
const CASE = pixelMat(T, { color: 0xeef3f6, ...G, transparent: true, opacity: .26, side: T.DoubleSide, depthWrite: false, name: 'GumCase' });
// the foil is the sheet's underside, so it is drawn on back faces; the bump map passes to the physical twin
function foilMat(map, bump, name = 'GumFoil'){ const m = pixelMat(T, { color: 0xffffff, map, ...G, side: T.BackSide, name }); m.bumpMap = bump; m.bumpScale = .004; return m; }
const FOIL_FOLDS = foilMat(foilFolds, foilBump);
const FRONTS = fronts.map((f)=>{ const m = foilMat(f.map, f.bump, 'GumFoilFront'); m.roughnessMap = m.metalnessMap = f.rm; return m; });
const PAPER = pixelMat(T, { color: 0xffffff, map: paperMap, ...G, name: 'GumPaper' });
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
// the card across the front, just outside the clear wall
{ const card = mesh(new T.PlaneGeometry(CARD_W, CARD_H), CARD, 'GumLabel'); card.position.set(0, .07 + CARD_H/2, OD/2 + .004); body.add(card);
  const back = mesh(new T.PlaneGeometry(CARD_W, CARD_H), INSERT, 'GumLabelBack'); back.rotation.y = Math.PI; back.position.copy(card.position); back.position.z -= .002; body.add(back); }

// ---------- the wrapper: one sheet of paper-backed foil, folded round the gum ----------
// Laid flat, the sheet lies in z = 0 with the paper up (+z) and the foil down; u runs across the stick (x),
// v along it (y), and the back panel, W x L, lies under the gum. It is folded after the user's drawing:
// first the two long flaps come over the front, curling round the stick's sides, and meet in a zig-zag
// seam (the flap from -x on top, its edge where the photo has its seam); then each end folds over the
// front as well, taking the flaps with it. It opens the other way round: the ends, then the flaps.
// All four edges of the sheet are cut in a zig-zag. Seen from the front, the folded stick is the photo.
const W = SW, L = SL;
const SEAM = .55;                                     // the seam, as a share of the width from the -x side (the photo's top)
const E_TOP = .0975*L, E_BOT = .0625*L;               // how far each end tuck reaches over the front (as in the photo)
const R_OUT = H2 + .004, R_IN = H2;                   // the flaps' curl round the sides; the outer flap lies just over the inner
const R_FLAT = .003;                                  // past the gum's ends the paper is pressed flat
const C_END = .06;                                    // the end tucks' curl
const TOOTH = .1, DEPTH = .06, BAND = .16;            // the zig-zag cut: pitch, depth, and how far in the grid eases to it
const F_OUT = Math.PI*R_OUT + SEAM*W + DEPTH/2;       // each flap's width, laid flat
const F_IN = Math.PI*R_IN + (1 - SEAM)*W + DEPTH/2 + .06;
const U0 = -W/2 - F_OUT, U1 = W/2 + F_IN;
const V0 = -L/2 - Math.PI*C_END - E_BOT, V1 = L/2 + Math.PI*C_END + E_TOP;
const NU = Math.ceil((U1 - U0)/.025), NV = Math.ceil((V1 - V0)/.025), NVERT = (NU + 1)*(NV + 1);
const tri = (t)=>{ const f = ((t/TOOTH) % 1 + 1) % 1; return 1 - Math.abs(2*f - 1); };   // 0 at a tooth's tip, 1 in a notch
const smooth = (a, b, t)=>{ const k = Math.min(1, Math.max(0, (t - a)/(b - a))); return k*k*(3 - 2*k); };
// the flat sheet: a grid, its outermost rows pulled in to the teeth
const FU = new Float32Array(NVERT), FV = new Float32Array(NVERT);
for (let j = 0, k = 0; j <= NV; j++) for (let i = 0; i <= NU; i++, k++){
  const u0 = U0 + i/NU*(U1 - U0), v0 = V0 + j/NV*(V1 - V0);
  const cut = (e, t)=>e < BAND ? DEPTH*tri(t)*(1 - e/BAND) : 0;
  FU[k] = u0 + cut(u0 - U0, v0) - cut(U1 - u0, v0);
  FV[k] = v0 + cut(v0 - V0, u0) - cut(V1 - v0, u0);
}
// a curl of radius r through angle a, s past its hinge: how far out and how far up
function bend(s, r, a){
  if (s <= r*a){ const f = s/r; return [r*Math.sin(f), r*(1 - Math.cos(f))]; }
  const e = s - r*a; return [r*Math.sin(a) + e*Math.cos(a), r*(1 - Math.cos(a)) + e*Math.sin(a)];
}
// fold the sheet: A gives each fold's angle, PI shut and near 0 open
function fold(A, out){
  for (let k = 0; k < NVERT; k++){
    const u = FU[k], v = FV[k], av = Math.abs(v);
    let x = u, y = v, z = 0;
    const s = Math.abs(u) - W/2;
    if (s > 0){
      const outer = u < 0, flat = smooth(GL/2, L/2, av);
      const r = (outer ? R_OUT : R_IN)*(1 - flat) + (outer ? 2*R_FLAT : R_FLAT)*flat;
      const [o, h] = bend(s, r, outer ? A.out : A.in); x = Math.sign(u)*(W/2 + o); z = h;
    }
    const t = av - L/2;
    if (t > 0){
      const a = v > 0 ? A.top : A.bot, rho = C_END - z;
      let o, h;
      if (t <= C_END*a){ const f = t/C_END; o = rho*Math.sin(f); h = C_END - rho*Math.cos(f); }
      else { const e = t - C_END*a; o = rho*Math.sin(a) + e*Math.cos(a); h = C_END - rho*Math.cos(a) + e*Math.sin(a); }
      y = Math.sign(v)*(L/2 + o); z = h;
    }
    out[3*k] = x; out[3*k + 1] = y; out[3*k + 2] = z;
  }
  return out;
}
const SHUT = { out: Math.PI, in: Math.PI, top: Math.PI, bot: Math.PI };
// uvs: the paper in inches; the foil where each point ends up on the shut stick's front, so the shut stick
// shows the photo; the back panel's foil, as seen from behind
const shutPos = fold(SHUT, new Float32Array(3*NVERT));
const uvFlat = [], uvFront = [], uvBack = [];
const c01 = (t)=>Math.min(1, Math.max(0, t));
for (let k = 0; k < NVERT; k++){
  uvFlat.push(FU[k], FV[k]);
  uvFront.push(c01((shutPos[3*k + 1] + L/2)/L), 1 - c01((shutPos[3*k] + W/2)/W));
  uvBack.push(c01((FV[k] + L/2)/L), c01((FU[k] + W/2)/W));
}
const UV_FLAT = new T.Float32BufferAttribute(uvFlat, 2), UV_FRONT = new T.Float32BufferAttribute(uvFront, 2), UV_BACK = new T.Float32BufferAttribute(uvBack, 2);
const idxAll = [], idxFlap = [], idxBack = [];
for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++){
  const a = j*(NU + 1) + i, b = a + 1, c = a + NU + 1, d = c + 1;
  const cu = (FU[a] + FU[d])/2, cv = (FV[a] + FV[d])/2, back = Math.abs(cu) < W/2 && Math.abs(cv) < L/2;
  idxAll.push(a, b, d, a, d, c); (back ? idxBack : idxFlap).push(a, b, d, a, d, c);
}
const IDX_ALL = new T.Uint32BufferAttribute(idxAll, 1), IDX_FLAP = new T.Uint32BufferAttribute(idxFlap, 1), IDX_BACK = new T.Uint32BufferAttribute(idxBack, 1);
// three views of one set of points: the paper (all of it), the foil of the flaps and ends, the foil of the back panel
function sheetGeos(pos){
  const nrm = new T.Float32BufferAttribute(new Float32Array(3*NVERT), 3);
  const mk = (uv, idx)=>{ const g = new T.BufferGeometry(); g.setAttribute('position', pos); g.setAttribute('normal', nrm); g.setAttribute('uv', uv);
    g.setIndex(idx); g.boundingSphere = new T.Sphere(new T.Vector3(), 2.6); return g; };
  const geos = [mk(UV_FLAT, IDX_ALL), mk(UV_FRONT, IDX_FLAP), mk(UV_BACK, IDX_BACK)];
  geos[0].computeVertexNormals(); return geos;
}
const SHUT_GEOS = sheetGeos(new T.Float32BufferAttribute(shutPos, 3));
const setGeos = (s, geos)=>{ if (s.geos !== geos){ s.sheet.forEach((m, i)=>{ m.geometry = geos[i]; }); s.geos = geos; } };

// a stick's own copy of the sheet, and the gum, made the first time it is opened
function buildRig(stick){
  const d = stick.d, rig = new T.Group(); stick.turn.add(rig);
  const pos = new T.Float32BufferAttribute(new Float32Array(shutPos), 3); pos.setUsage(T.DynamicDrawUsage);
  // the gum, lying on the paper; its words on top
  const gum = mesh(new RoundedBoxGeometry(GW, GL, GT, 3, .02), GUM, 'Gum'); gum.position.z = -H2 + .004 + GT/2; rig.add(gum);
  const pm = pixelMat(T, { map: gumMap(d), tex: [GL*40, GW*40], ...G, name: 'GumPrint' });
  const print = mesh(new T.PlaneGeometry(GL, GW), pm, 'GumPrint'); print.geometry.rotateZ(Math.PI/2);
  print.position.z = gum.position.z + GT/2 + .0008; rig.add(print);
  stick.rig = { grp: rig, pos, geos: sheetGeos(pos) };
}

// ---------- the 24 sticks ----------
// day d (0 = Dec 1): front row left to right first, then each row behind it
const sticks = [];
for (let d = 0; d < N; d++){
  const c = d % COLS, r = Math.floor(d/COLS);
  const grp = new T.Group(); grp.name = 'GumStick' + (d + 1); grp.userData.day = d;
  const home = new T.Vector3(xCol(c), BASE + r*STEP + SL/2, zRow(r));
  grp.position.copy(home); model.add(grp);
  // the sheet is folded on its +z side; in the pack the stick is turned round so the smooth, printed panel faces out
  const turn = new T.Group(); turn.rotation.y = Math.PI; grp.add(turn);
  const wrap = new T.Group(); wrap.position.z = -H2; turn.add(wrap);
  const sheet = [mesh(SHUT_GEOS[0], PAPER, 'GumPaper'), mesh(SHUT_GEOS[1], FOIL_FOLDS, 'GumFoil'), mesh(SHUT_GEOS[2], FRONTS[d], 'GumFoilFront')];
  sheet.forEach((m)=>wrap.add(m));
  sticks.push({ d, grp, turn, sheet, geos: SHUT_GEOS, home, p: 0, goal: 0, rig: null });
}

// ---------- pulling a stick out and unfolding it ----------
// p runs 0 (in the pack) to 1 (unwrapped, in front of the pack): up out of the pack, over to the front, then unfold
const SHOW = new T.Vector3(0, 4.6, 1.5);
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
  // on its way over it turns round, printed front away, so the folded side faces you to be opened
  s.turn.rotation.y = Math.PI*(1 - ease(fly));
  // the wrapper, after the user's drawing: both ends open, then the outer flap, then the inner one;
  // the paper keeps a little of its curl
  const open = p > .52;
  if (open && !s.rig) buildRig(s);
  if (s.rig) s.rig.grp.visible = open;
  setGeos(s, open ? s.rig.geos : SHUT_GEOS);
  if (open){
    const shut = (k, rest)=>Math.PI - (Math.PI - rest)*ease(k);
    fold({ top: shut(span(p, .53, .7), .14), bot: shut(span(p, .56, .73), .14),
      out: shut(span(p, .7, .86), .12), in: shut(span(p, .8, .97), .1) }, s.rig.pos.array);
    s.rig.pos.needsUpdate = true; s.rig.geos[0].computeVertexNormals();
  }
}

let out = null, queued = null;        // the stick that is out (or on its way), and the next one asked for
const msg = document.getElementById('gum-msg');
function choose(d){
  if (lidOpen < 1) setLid(true);
  if (spin) sb?.click();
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
  hero:  [[-3.7, 5.6, 12.2], [0, 1.85, .1]],
  front: [[0, 3.2, 18.5], [0, 2.2, .4]],
  side:  [[18, 4.2, 2], [0, 2.3, .4]],
  top:   [[0, 19, 4.5], [0, 2.2, 0]],
  shop:  [[-3.7, 5.6, 12.2], [0, 1.85, .1]],
  read:  [[0, 5.4, 12.6], [0, 3.3, .9]],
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
const sb = document.getElementById('gum-spin'); sb?.setAttribute('aria-pressed', spin); ctr.autoRotate = spin;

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
sb?.addEventListener('click', ()=>{ spin = !spin; ctr.autoRotate = spin; press(sb, spin); });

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
