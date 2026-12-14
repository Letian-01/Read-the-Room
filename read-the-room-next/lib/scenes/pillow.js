// Sleep On It pillowcase: a plump white cotton pillow embroidered with five thought
// bubbles, laid out after the user's pic 1. Each bubble holds a real bedtime thought,
// set in Myriad (the artwork's typeface) and flowed around the bubbles stitched on top
// of it, so no line hides under another bubble.
// Show modes: the pillow alone (default), and Sleep on it: a black low-poly bust lofted
// from the profile silhouette of pic 2, lying on the pillow so from above the profile
// sits over the bubbles like pic 3.
// Low-poly and low-res like the blind: a coarse mesh in matte, unlit materials, with all the light
// and shade painted on as coloured pixels on the same grid as the pixelated embroidery.

// Shared by both pillowcases: the pillow, the sleeper and the page wiring are the same;
// each case supplies only its embroidery (design paints it in big-canvas pixels).
//   key: id prefix; the page provides #p-<key>, #<key>-view, #<key>-load, #<key>-spin
import { pixelMat } from './lowpoly';
import { realize, smooth, spring } from './real';

export function initPillow(T) { createPillow(T, 'pillow'); }
export function initScalePillow(T) { createPillow(T, 'scales', paintScales); }

function createPillow(T, key, design) {
const ROOT = document.getElementById('p-' + key);
const view = document.getElementById(key + '-view');

// ---------- the thoughts ----------
// Bubbles in pillow-top fractions, back to front (later ones are stitched over earlier ones).
// tone: light grey satin with ink thread, or dark grey satin with white thread, as in pic 1.
const BUBBLES = [
  { cx:.377, cy:.262, rx:.104, ry:.196, dark:true, trail:[[.428,.483,.016],[.441,.533,.009]],
    text:"Did I say “you too” when the waiter said enjoy your meal? I did. He is telling his family about it right now." },
  { cx:.187, cy:.418, rx:.122, ry:.358, dark:false, trail:[[.264,.760,.016],[.288,.806,.009]],
    text:"Should I take the new job? More money, a desk by the window, a manager who says “circle back” and means it. But I like my team. I like knowing where the good mugs are. Everyone says sleep on it, so here I am, sleeping on it. Any minute now the answer will come to me. Any minute." },
  { cx:.651, cy:.614, rx:.217, ry:.118, dark:false, trail:[[.796,.740,.016],[.778,.795,.009]],
    text:"Remember: buy oat milk, call Mum back, return the parcel, and figure out what I actually want from life. In that order." },
  { cx:.596, cy:.506, rx:.081, ry:.219, dark:true, trail:[[.524,.706,.016],[.505,.761,.009]],
    text:"Is it too late to learn the cello? Everyone says it’s never too late. Everyone also says that at 2 a.m." },
  { cx:.742, cy:.200, rx:.204, ry:.196, dark:false, trail:[[.867,.403,.017],[.848,.463,.009]],
    text:"What did she mean by “ok.” with a full stop? Nobody types a full stop by accident. I should read it again. No. Phone down, eyes closed. I’ll reply in the morning, when I’m a calmer, better rested person who doesn’t count punctuation." },
];

// centre the whole design, trails included, on this box on the pillow top (fractions of the top);
// placed by the user on the Top view
const PW_PH = 2080/1280;
const BOX = { x0:.076, x1:.936, y0:.135, y1:.862 };
{ let x0 = 1, x1 = 0, y0 = 1, y1 = 0;
  for (const b of BUBBLES){ x0 = Math.min(x0, b.cx - b.rx); x1 = Math.max(x1, b.cx + b.rx); y0 = Math.min(y0, b.cy - b.ry); y1 = Math.max(y1, b.cy + b.ry);
    for (const [tx, ty, r] of b.trail){ y1 = Math.max(y1, ty + r*PW_PH); x1 = Math.max(x1, tx + r); } }
  // full original size (the user wants it unscaled): centre the design on the box
  const sx = 1, sy = 1;
  const mx = (x)=>x + (BOX.x0 + BOX.x1 - x0 - x1)/2, my = (y)=>y + (BOX.y0 + BOX.y1 - y0 - y1)/2;
  for (const b of BUBBLES){ b.cx = mx(b.cx); b.cy = my(b.cy); b.rx *= sx; b.ry *= sy;
    for (const t of b.trail){ t[0] = mx(t[0]); t[1] = my(t[1]);  } } }

// ---------- textures: painted at full size, then shrunk to texel size ----------
let seed = 7;
const rnd = ()=>{ seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const canvas = (w,h)=>{ const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const nearest = (t)=>smooth(T, t);
function shrink(big, small){ const x = small.getContext('2d'); x.imageSmoothingQuality = 'high'; x.clearRect(0,0,small.width,small.height); x.drawImage(big, 0, 0, small.width, small.height); }

const W = 13, D = 8;                       // pillow footprint, world units
const PW = 2080, PH = 1280, SW = 2080, SH = 1280;   // realistic style: the embroidery at a sharper resolution   // big paint canvas and the texel-size print
const big = canvas(PW, PH), small = canvas(SW, SH);
const topMap = nearest(new T.CanvasTexture(small));
const FONT = '"RTR Myriad", "Myriad Pro", Helvetica, Arial, sans-serif';

// split a paragraph into lines that fit the room left in each band of the bubble
function layout(x, b, front, size){
  const lh = size * 1.18, pad = size * .9, words = b.text.split(' ');
  const ex = b.rx*PW, ey = b.ry*PH, cx = b.cx*PW, cy = b.cy*PH;
  // where a line at height y can go: the bubble's chord, minus any bubble stitched over it
  const room = (y)=>{
    const top = y - lh*.42, bot = y + lh*.42; let lo = Infinity, hi = -Infinity;
    for (const yy of [top, bot]){ const k = 1 - ((yy - cy)/(ey - pad*.6))**2; if (k <= 0) return null;
      const h = (ex - pad) * Math.sqrt(k); lo = Math.min(lo, -h); hi = Math.max(hi, h); }
    let segs = [[cx - Math.min(-lo, hi), cx + Math.min(-lo, hi)]];
    for (const f of front){ const fx = f.cx*PW, fy = f.cy*PH, fex = f.rx*PW + size*.6, fey = f.ry*PH + size*.6;
      let w = 0; for (const yy of [top, y, bot]){ const k = 1 - ((yy - fy)/fey)**2; if (k > 0) w = Math.max(w, fex*Math.sqrt(k)); }
      if (!w) continue; const out = [];
      for (const [a, c] of segs){ if (fx + w <= a || fx - w >= c){ out.push([a, c]); continue; }
        if (fx - w > a) out.push([a, fx - w]); if (fx + w < c) out.push([fx + w, c]); }
      segs = out; }
    segs = segs.filter(([a, c])=>c - a > size*2.2);
    return segs.length ? segs.reduce((m, s)=>s[1]-s[0] > m[1]-m[0] ? s : m) : null;
  };
  // try a start height; return lines or null if the words don't fit
  const fit = (y0)=>{ const lines = []; let i = 0;
    for (let y = y0; i < words.length; y += lh){
      if (y > cy + ey) return null; const r = room(y); if (!r) { if (lines.length) return null; continue; }
      let line = words[i]; if (x.measureText(line).width > r[1]-r[0]) return null; i++;
      while (i < words.length && x.measureText(line + ' ' + words[i]).width <= r[1]-r[0]) line += ' ' + words[i++];
      lines.push([line, (r[0]+r[1])/2, y]); }
    return lines; };
  // centre the paragraph vertically: shrink the type until it fits, then pick the start that centres it
  let best = null;
  for (let y0 = cy - ey + pad; y0 < cy; y0 += lh*.25){ const l = fit(y0); if (!l) continue;
    const mid = (l[0][2] + l[l.length-1][2]) / 2, score = Math.abs(mid - cy);
    if (!best || score < best.score) best = { l, score }; }
  return best ? best.l : null;
}

function satin(x, b){
  const cx = b.cx*PW, cy = b.cy*PH, ex = b.rx*PW, ey = b.ry*PH;
  x.save(); x.beginPath(); x.ellipse(cx, cy, ex, ey, 0, 0, Math.PI*2); x.clip();
  x.fillStyle = b.dark ? '#7d7d7d' : '#d7d7d5'; x.fillRect(cx-ex, cy-ey, ex*2, ey*2);
  // satin stitch: long parallel floats across the fill
  x.strokeStyle = b.dark ? 'rgba(255,255,255,.06)' : 'rgba(255,255,255,.35)'; x.lineWidth = 2;
  for (let s = -ey*2; s < ex*2 + ey*2; s += 6){ x.beginPath(); x.moveTo(cx - ex + s, cy - ey); x.lineTo(cx - ex + s - ey*.6, cy + ey); x.stroke(); }
  x.restore();
  // edge: a raised split-stitch outline, slightly darker than the fill
  x.strokeStyle = b.dark ? '#6b6b6b' : '#c3c3c1'; x.lineWidth = 6;
  x.beginPath(); x.ellipse(cx, cy, ex - 2, ey - 2, 0, 0, Math.PI*2); x.stroke();
}

// bare = the underside: same cotton, weave, hem and speckle, without the embroidery
function paintTop(bare){
  const B = bare ? canvas(PW, PH) : big, Sm = bare ? canvas(SW, SH) : small;
  const x = B.getContext('2d');
  // white cotton: base, a fine plain weave, and a few soft folds pressed in
  x.fillStyle = '#f5f5f3'; x.fillRect(0, 0, PW, PH);
  seed = 11; x.globalAlpha = .05; x.fillStyle = '#9a9a96';
  for (let i = 0; i < PW; i += 4) x.fillRect(i, 0, 1, PH);
  for (let j = 0; j < PH; j += 4) x.fillRect(0, j, PW, 1);
  x.globalAlpha = 1;
  // the open end: a turned-back hem with a line of straight stitches
  x.fillStyle = '#eeeeec'; x.fillRect(PW*.915, 0, PW*.085, PH);
  x.strokeStyle = '#d2d2cf'; x.lineWidth = 3; x.setLineDash([16, 10]);
  x.beginPath(); x.moveTo(PW*.925, 0); x.lineTo(PW*.925, PH); x.stroke(); x.setLineDash([]);
  x.fillStyle = 'rgba(0,0,0,.05)'; x.fillRect(PW*.913, 0, 4, PH);

  const size = 41;
  if (!bare && design) design(x, { PW, PH, FONT });
  else if (!bare) BUBBLES.forEach((b, i)=>{
    for (const [tx, ty, r] of b.trail){
      x.fillStyle = b.dark ? '#7d7d7d' : '#d7d7d5'; x.beginPath(); x.arc(tx*PW, ty*PH, r*PW, 0, Math.PI*2); x.fill();
      x.strokeStyle = b.dark ? '#6b6b6b' : '#c3c3c1'; x.lineWidth = 5; x.stroke(); }
    satin(x, b);
    x.font = `${size}px ${FONT}`; x.textAlign = 'center'; x.textBaseline = 'middle';
    let s = size, lines = null;
    while (!lines && s > 22){ x.font = `${s}px ${FONT}`; lines = layout(x, b, BUBBLES.slice(i+1), s); if (!lines) s -= 2; }
    for (const [t, lx, ly] of lines || []){
      // thread: a dark under-stitch a hair below, then the face of the letter
      x.fillStyle = b.dark ? 'rgba(0,0,0,.25)' : 'rgba(0,0,0,.12)'; x.fillText(t, lx + 1, ly + 2);
      x.fillStyle = b.dark ? '#f7f7f7' : '#262626'; x.fillText(t, lx, ly); }
  });
  shrink(B, Sm);
  // cotton speckle so the flat-on print still reads as fabric
  const sx = Sm.getContext('2d'), d = sx.getImageData(0, 0, SW, SH), a = d.data; seed = 21;
  for (let i = 0; i < a.length; i += 4){ const k = .96 + rnd()*.05; a[i] = Math.min(255, a[i]*k); a[i+1] = Math.min(255, a[i+1]*k); a[i+2] = Math.min(255, a[i+2]*k); }
  sx.putImageData(d, 0, 0);
  if (bare) return nearest(new T.CanvasTexture(Sm));
  topMap.needsUpdate = true;
}
paintTop();
// the artwork's typeface: repaint once Myriad has loaded
new FontFace('RTR Myriad', 'url(/fonts/MyriadPro-Regular.otf)').load()
  .then(f=>{ document.fonts.add(f); paintTop(); }).catch(()=>{})
  .finally(()=>document.getElementById(key + '-load')?.remove());

// ---------- scene ----------
const renderer = new T.WebGLRenderer({antialias:true, alpha:true, preserveDrawingBuffer:true});
renderer.outputEncoding = T.sRGBEncoding; renderer.setClearColor(new T.Color(0xffffff), 0);
view.prepend(renderer.domElement);
const scene = new T.Scene();
const cam = new T.PerspectiveCamera(30, 1, .1, 300);

// ---------- pillow: two quilted surfaces pinched together at a seam ----------
// u, v run -1..1 across the footprint; the puff falls to zero at the seam, so the corners pinch into ears.
const NU = 96, NV = 60, H = 1.5, HB = .55, SEAM = .62;
const puff = (u, v)=>Math.pow(Math.max(0, 1 - Math.abs(u)**3.2), .55) * Math.pow(Math.max(0, 1 - Math.abs(v)**2.6), .6);
// a few loose folds, stronger near the edges where the case gathers
const fold = (u, v)=>{ const e = Math.max(Math.abs(u), Math.abs(v))**2;
  return (.05*Math.sin(u*9.1 + v*3.3) + .04*Math.sin(v*11.7 - u*5.2) + .03*Math.sin(u*21 + v*13)) * (.25 + e); };
const DENT = { x:-.2, z:.3, r:2.4, depth:.45 };   // where the head sinks in, in world units
let dent = 0;   // 0..1, eased in while someone is sleeping on it
function side(sign){
  const g = new T.PlaneGeometry(2, 2, NU, NV), p = g.attributes.position, uv = g.attributes.uv, own = new Float32Array(p.count*2);
  for (let i = 0; i < p.count; i++){ const u = p.getX(i), v = -p.getY(i); own[i*2] = u; own[i*2+1] = v;
    uv.setXY(i, (u + 1)/2, sign > 0 ? 1 - (v + 1)/2 : (v + 1)/2);
    // the outline bows in a little along each edge, like a stuffed case
    const x = u * W/2 * (1 - .035*(1 - v*v)), z = v * D/2 * (1 - .06*(1 - u*u));
    p.setXYZ(i, x, 0, z); }
  if (sign < 0) g.index.array.reverse();
  g.userData.base = Float32Array.from(p.array); g.userData.own = own;
  // keep each vertex's own u, v: the bowed outline must not shift where the puff falls to zero at the seam
  return g;
}
const topGeo = side(1), botGeo = side(-1);
function shape(){
  for (const [g, sign] of [[topGeo, 1], [botGeo, -1]]){
    const p = g.attributes.position, b = g.userData.base, o = g.userData.own;
    for (let i = 0; i < p.count; i++){ const x = b[i*3], z = b[i*3+2], u = o[i*2], v = o[i*2+1], f = puff(u, v);
      let y = sign > 0 ? SEAM + H*f + fold(u, v)*f : SEAM - HB*f*.95 - .02*f;
      if (sign < 0) y = Math.max(0, y);
      if (sign > 0 && dent){ const d2 = ((x - DENT.x)**2*.55 + (z - DENT.z)**2) / DENT.r**2; y -= dent * DENT.depth * f * Math.exp(-d2*2.2); }
      p.setY(i, y); }
    p.needsUpdate = true; g.computeVertexNormals(); }
}
shape();
const pillow = new T.Group(); pillow.name = 'Pillow'; scene.add(pillow);
const TOP = pixelMat(T, { map: topMap, tex: [SW, SH], side: T.DoubleSide, name:'Embroidery' });
const BOT = pixelMat(T, { map: paintTop(true), tex: [SW, SH], side: T.DoubleSide, name:'Cotton' });
const topMesh = new T.Mesh(topGeo, TOP); topMesh.name = 'PillowTop'; pillow.add(topMesh);
pillow.add(new T.Mesh(botGeo, BOT));
pillow.rotation.y = -.04;

// ---------- person: a bust lofted from the pic 2 profile ----------
// The profile, traced in image pixels (770 x 886, face to the left): front edge and back edge, top to bottom.
const FRONT = [[450,78],[330,104],[262,146],[226,205],[218,262],[196,290],[160,318],[142,342],[140,362],[160,380],[150,402],
  [144,420],[138,438],[146,452],[139,466],[136,500],[146,530],[178,548],[238,556],[284,580],[304,630],[322,700],[300,748],[262,806],[232,886]];
const BACK = [[450,78],[540,96],[610,140],[660,210],[680,290],[672,370],[650,440],[612,500],[560,540],[540,560],[540,620],
  [556,690],[598,760],[650,830],[680,886]];
// half-width across the shoulders (side to side) at each height
const WIDTH = [[78,0],[86,70],[100,120],[130,165],[180,195],[260,212],[360,212],[440,200],[500,180],[545,150],[575,118],
  [640,112],[700,124],[740,170],[780,260],[830,330],[886,360]];
const lerpAt = (pts, y)=>{ for (let i = 1; i < pts.length; i++) if (y <= pts[i][0]){ const [y0, a] = pts[i-1], [y1, b] = pts[i]; return a + (b - a)*(y - y0)/(y1 - y0); } return pts[pts.length-1][1]; };
const edge = (pts)=>pts.map(([x, y])=>[y, x]);
const FE = edge(FRONT), BE = edge(BACK);
const S = .0108, END = 90;   // END: how far the rounded chest runs past the traced edge, image px   // image pixels to world units
// twist > 0 turns the head a quarter turn about the neck, as when lying on your back with your cheek on the pillow
function bustGeo(twist){
  // below the traced edge the chest rounds off like a carved bust, so no flat cut shows when it lies down
  const ys = []; for (let y = 80; y < 886; y += y < 140 ? 2 : y < 600 ? 4 : 6) ys.push(y);   // studio-real style: fine rings
  for (let k = 0; k < 16; k++) ys.push(886 + END*Math.sin(k/16*Math.PI/2));
  const R = 72, pos = [], idx = [], AX = (420 - 450)*S;
  const put = (x, y, z)=>{ // x, z in world units about the image's x = 450; y in image pixels
    const k = Math.min(1, Math.max(0, (720 - y)/170)), f = -twist * Math.PI/2 * k*k*(3 - 2*k);
    const dx = x - AX; pos.push(AX + dx*Math.cos(f) + z*Math.sin(f), (886 - y)*S, -dx*Math.sin(f) + z*Math.cos(f)); };
  put(0, 78, 0);   // crown
  for (const y of ys){
    const r = y > 886 ? Math.sqrt(Math.max(.04, 1 - ((y - 886)/END)**2)) : 1;
    const xf = lerpAt(FE, y), xb = lerpAt(BE, y), c = (xf + xb)/2, a = r*(xb - xf)/2, b = r*lerpAt(WIDTH, y);
    for (let j = 0; j < R; j++){ const t = j/R*Math.PI*2, ct = Math.cos(t);
      // narrower toward the face, so the nose and chin read as a ridge
      const z = b * Math.sin(t) * (1 - .32*Math.max(0, ct)**2);
      put((c - a*ct - 450)*S, y, z*S); }
  }
  for (let j = 0; j < R; j++) idx.push(0, 1 + (j+1)%R, 1 + j);
  for (let r = 0; r < ys.length - 1; r++) for (let j = 0; j < R; j++){
    const a = 1 + r*R + j, b = 1 + r*R + (j+1)%R, c = a + R, d = b + R; idx.push(a, b, c, b, d, c); }
  const base = pos.length/3; put((lerpAt(FE,886)/2 + lerpAt(BE,886)/2 - 450)*S, 886 + END, 0);
  const last = 1 + (ys.length - 1)*R; for (let j = 0; j < R; j++) idx.push(base, last + j, last + (j+1)%R);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  g.computeVertexNormals(); return g;   // studio-real style: smooth shading
}
const INK = pixelMat(T, { color: 0x2a2a2a, cell: .06, lo: .5, hi: 1.1, side: T.DoubleSide, name:'Silhouette' });
// asleep: on their back, shoulders flat, cheek in the dent and the face turned to the left,
// so from above the profile lies over the bubbles as in pic 3
const sleeper = new T.Mesh(bustGeo(1), INK); sleeper.name = 'Sleeper'; scene.add(sleeper);
{ const m = new T.Matrix4().makeBasis(new T.Vector3(0,-1,0), new T.Vector3(0,0,-1), new T.Vector3(1,0,0)); sleeper.quaternion.setFromRotationMatrix(m); }
const LIE_Y = 3.62; sleeper.position.set(-.1, LIE_Y, 6.5);

// ---------- show modes ----------
let mode = 'pillow', drop = null;
const FALL = { x: 0, v: 0 }, DS = { x: 0, v: 0 };   // the sleeper's fall, and the dent's spring
function show(m){
  mode = m; sleeper.visible = m === 'sleep';
  if (m === 'sleep'){ drop = performance.now(); FALL.x = 2.2; FALL.v = 0; }
  ROOT.querySelectorAll('[data-m]').forEach(b=>press(b, b.dataset.m === m));
  go(m === 'sleep' ? 'top' : 'hero');
  ROOT.querySelectorAll('[data-v]').forEach(b=>press(b, b.dataset.v === (m === 'sleep' ? 'top' : 'hero')));
}

// ---------- camera views + controls ----------
const ctr = new T.OrbitControls(cam, renderer.domElement);
ctr.enableDamping = true; ctr.target.set(0,1,0); ctr.minDistance = 6; ctr.maxDistance = 70; ctr.autoRotateSpeed = 1.4;
const V = {
  pillow: { hero:[[11,12,17],[0,.8,0]], top:[[0,26,.01],[0,0,0]], edge:[[2,2.2,19],[0,1,0]], close:[[-3.5,11,7.5],[-2.5,1.5,-1.4]] },
  sleep:  { hero:[[5,19,19],[0,1.5,.8]], top:[[0,30,1.21],[0,0,1.2]], edge:[[-20,4,4],[0,2,1.2]], close:[[-6,13,10],[-1.5,2.5,-.8]] },
};
let tween = null;
function go(k){ const [pp,t] = V[mode][k]; tween = {p0:cam.position.clone(), t0:ctr.target.clone(), p:new T.Vector3(...pp), t:new T.Vector3(...t), s:performance.now()}; }
cam.position.set(...V.pillow.hero[0]); ctr.target.set(...V.pillow.hero[1]);

function size(){ const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return;
  renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.setSize(w,h,false);
  cam.aspect = w/h; cam.fov = cam.aspect < 1.3 ? 2*Math.atan(Math.tan(12.5*Math.PI/180)*1.3/cam.aspect)*180/Math.PI : 25; cam.updateProjectionMatrix(); }
const ro = new ResizeObserver(size); ro.observe(view);
let spin = !matchMedia('(prefers-reduced-motion: reduce)').matches;
const sb = document.getElementById(key + '-spin'); sb.setAttribute('aria-pressed', spin); ctr.autoRotate = spin;

function loop(now){
  if (ROOT.hidden){ requestAnimationFrame(loop); return; }
  if (tween){ const k = Math.min(1,(now-tween.s)/700), e = k<.5?2*k*k:1-((-2*k+2)**2)/2;
    cam.position.lerpVectors(tween.p0,tween.p,e); ctr.target.lerpVectors(tween.t0,tween.t,e); if(k===1) tween=null; }
  // the head settles in: the pillow gives under it while the person lowers into place
  const dt = Math.min(.05, (now - (loop.t || now))/1000); loop.t = now;
  // the head falls under gravity onto the uncompressed pillow, then sinks as the filling gives
  // under it, past rest and back a little (the dent is a damped spring)
  const sink = ()=>(1 - DS.x)*DENT.depth*.9;
  if (drop !== null){ FALL.v -= 386/2*dt; FALL.x += FALL.v*dt;      // gravity, in scene units (about 2 in each)
    if (FALL.x <= 0){ FALL.x = 0; DS.v += -FALL.v*.05; drop = null; }
    sleeper.position.y = LIE_Y + sink() + FALL.x; }
  else if (mode === 'sleep') sleeper.position.y = LIE_Y + sink();
  const dGoal = mode === 'sleep' && drop === null ? 1 : 0;
  if (Math.abs(DS.x - dGoal) > .002 || Math.abs(DS.v) > .002){ dent = Math.max(0, spring(DS, dGoal, dt, 40, 6)); shape(); }
  else if (dent !== dGoal){ dent = DS.x = dGoal; DS.v = 0; shape(); }
  ctr.update(); renderer.render(scene, cam); requestAnimationFrame(loop);
}
realize(T, renderer, scene, { unit: 2, ground: 0, lights: null });
size(); requestAnimationFrame(loop);

const press = (el,on)=>el.setAttribute('aria-pressed', on);
ROOT.querySelectorAll('[data-m]').forEach(b=>b.addEventListener('click', ()=>show(b.dataset.m)));
ROOT.querySelectorAll('[data-v]').forEach(b=>b.addEventListener('click',()=>{
  ROOT.querySelectorAll('[data-v]').forEach(x=>press(x,x===b)); go(b.dataset.v); }));
sb.addEventListener('click',()=>{ spin = !spin; ctr.autoRotate = spin; press(sb, spin); });
show('pillow');

// back to the default state after every tab change (see RESET_EVENT in useThree), with no easing
window.addEventListener('rtr-reset', ()=>{
  show('pillow'); drop = null; dent = 0; DS.x = DS.v = 0; FALL.x = FALL.v = 0; shape(); sleeper.position.y = LIE_Y;
  if (tween) tween.s = -1e9;
});

// hooks for offline export
window['__' + key] = { scene, cam, ctr, renderer, show, go, repaint: paintTop };
}

// ---------- the second case: a balance scale weighing the day's pros against its cons ----------
// Laid out after the user's artwork: a beam across the top, a post down to a domed base, and two
// tapered pans that hold the day's pros (left) and cons (right), labelled underneath.
// Coordinates in pillow-top fractions, then centred on the pillow like the first case.
const PROS = "Said no to the extra project. Ate lunch in the sun. Someone said my idea was good, and it was.";
const CONS = "Felt guilty for saying no. Coffee down the white shirt. Hit reply all. Still haven\u2019t decided about the job.";
const SCALE = (()=>{
  const d = {
    beam: [[.216,.086],[.830,.069]], post: [.520,.086,.606],
    dome: [.376,.676,.606,.723],                      // x0, x1, top, base
    pans: [ { t:[.202,.236,.086], b:[.112,.333,.670], text:PROS, label:'PROS', ly:.739 },
            { t:[.811,.846,.069], b:[.723,.945,.657], text:CONS, label:'CONS', ly:.724 } ],
  };
  // centre the drawing, labels included, on the same box as the bubbles
  const x0 = .112, x1 = .945, y0 = .069, y1 = .775, BX = [.076,.936], BY = [.135,.862];
  const dx = (BX[0] + BX[1] - x0 - x1)/2, dy = (BY[0] + BY[1] - y0 - y1)/2;
  d.beam = d.beam.map(([x, y])=>[x + dx, y + dy]); d.post = [d.post[0] + dx, d.post[1] + dy, d.post[2] + dy];
  d.dome = [d.dome[0] + dx, d.dome[1] + dx, d.dome[2] + dy, d.dome[3] + dy];
  for (const p of d.pans){ p.t = [p.t[0] + dx, p.t[1] + dx, p.t[2] + dy]; p.b = [p.b[0] + dx, p.b[1] + dx, p.b[2] + dy]; p.ly += dy; p.cx = (p.b[0] + p.b[1])/2; }
  return d;
})();

// satin-filled shape: grey floats across it and a slightly darker raised edge, like the dark bubbles
function satinShape(x, path, box){
  const [bx, by, bw, bh] = box;
  x.save(); path(); x.fillStyle = '#7d7d7d'; x.fill(); x.clip();
  x.strokeStyle = 'rgba(255,255,255,.06)'; x.lineWidth = 2;
  for (let s = -bh; s < bw + bh; s += 6){ x.beginPath(); x.moveTo(bx + s, by); x.lineTo(bx + s - bh*.6, by + bh); x.stroke(); }
  x.restore(); path(); x.strokeStyle = '#6b6b6b'; x.lineWidth = 6; x.stroke();
}

function paintScales(x, { PW, PH, FONT }){
  const S = SCALE, X = (f)=>f*PW, Y = (f)=>f*PH;
  // beam and post: narrow satin bars
  const bar = (ax, ay, bx, by, w)=>{ const n = Math.hypot(bx - ax, by - ay), ox = -(by - ay)/n*w/2, oy = (bx - ax)/n*w/2;
    satinShape(x, ()=>{ x.beginPath(); x.moveTo(ax + ox, ay + oy); x.lineTo(bx + ox, by + oy); x.lineTo(bx - ox, by - oy); x.lineTo(ax - ox, ay - oy); x.closePath(); },
      [Math.min(ax, bx) - w, Math.min(ay, by) - w, Math.abs(bx - ax) + 2*w, Math.abs(by - ay) + 2*w]); };
  const [[b0x, b0y], [b1x, b1y]] = S.beam;
  bar(X(b0x - .02), Y(b0y), X(b1x + .02), Y(b1y), 12);
  const beamY = (fx)=>b0y + (b1y - b0y)*(fx - b0x)/(b1x - b0x);
  bar(X(S.post[0]), Y(beamY(S.post[0])), X(S.post[0]), Y(S.post[2]), 10);
  // domed base: a flat-bottomed half ellipse
  const [d0, d1, dt, db] = S.dome, dcx = X((d0 + d1)/2), drx = X((d1 - d0)/2);
  satinShape(x, ()=>{ x.beginPath(); x.moveTo(X(d0), Y(db)); x.bezierCurveTo(X(d0 + .02), Y(dt + .01), X(d0 + .1), Y(dt), dcx, Y(dt));
    x.bezierCurveTo(X(d1 - .1), Y(dt), X(d1 - .02), Y(dt + .01), X(d1), Y(db)); x.closePath(); }, [dcx - drx, Y(dt), drx*2, Y(db - dt)]);
  // the two pans, with the day's lines flowed to fit the taper, and the labels in black thread
  for (const p of S.pans){
    const [tl, tr, ty] = p.t, [bl, br, by] = p.b;
    satinShape(x, ()=>{ x.beginPath(); x.moveTo(X(tl), Y(ty)); x.lineTo(X(tr), Y(ty)); x.lineTo(X(br), Y(by)); x.lineTo(X(bl), Y(by)); x.closePath(); },
      [X(bl), Y(ty), X(br - bl), Y(by - ty)]);
    const widthAt = (py)=>{ const k = (py/PH - ty)/(by - ty); return X((br - bl)*k + (tr - tl)*(1 - k)); };
    const words = p.text.split(' '); let lines = null, size = 54;
    for (; size > 26 && !lines; size -= 2){
      x.font = `${size}px ${FONT}`; const lh = size*1.18, bottom = Y(by) - size*.9;
      // flow upward from the bottom so the paragraph sits in the wide end, as in the artwork
      for (let n = 1; n < 30 && !lines; n++){
        const out = []; let i = 0, ok = true;
        for (let k = 0; k < n && i < words.length; k++){
          const py = bottom - (n - 1 - k)*lh, room = widthAt(py - lh*.45) - size*.9;
          if (py - lh*.6 < Y(ty) + size){ ok = false; break; }
          let line = words[i]; if (x.measureText(line).width > room){ ok = false; break; } i++;
          while (i < words.length && x.measureText(line + ' ' + words[i]).width <= room) line += ' ' + words[i++];
          out.push([line, py]); }
        if (ok && i === words.length) lines = out;
      }
      if (lines) break;
    }
    x.textAlign = 'center'; x.textBaseline = 'middle';
    for (const [t, py] of lines || []){
      x.fillStyle = 'rgba(0,0,0,.25)'; x.fillText(t, X(p.cx) + 1, py + 2);
      x.fillStyle = '#f7f7f7'; x.fillText(t, X(p.cx), py); }
    x.font = `104px ${FONT}`;
    x.fillStyle = 'rgba(0,0,0,.15)'; x.fillText(p.label, X(p.cx) + 1, Y(p.ly) + 3);
    x.fillStyle = '#1e1e1e'; x.fillText(p.label, X(p.cx), Y(p.ly));
  }
}
