// coaster scene, ported unchanged from the original artifact's inline script.
// Runs once in the browser after the product markup is mounted.
import { pixelMat } from './lowpoly';
import { asReal, realize, spring } from './real';
import { hiAtlas, text, roundRect, grain, loadFont } from './hiatlas';

export function initCoaster(T) {

// T is three.js plus OrbitControls, passed in by the component
const ROOT = document.getElementById('p-coaster');
// ---------- one texture sheet for the whole model (painted surfaces, shrunk to PS1 size) ----------
const ATLAS_SRC = '/textures/coaster-atlas.png';
const R = {"coaster_top": [0, 0, 96, 96], "meter_face": [97, 0, 48, 48], "pole": [146, 0, 16, 48], "bill": [0, 150, 160, 80], "coaster_bottom": [0, 97, 32, 32], "meter_metal": [33, 97, 32, 32], "clamp": [66, 97, 32, 32], "dial": [99, 97, 32, 32], "glass": [162, 150, 40, 40], "pick": [244, 150, 6, 32], "dome": [174, 97, 48, 24], "collar": [223, 97, 32, 16], "liquid": [203, 150, 20, 20], "olive": [224, 150, 12, 12], "coaster_side": [34, 130, 96, 8], "pimento": [237, 150, 6, 6], "slot": [140, 130, 8, 8], "coin": [151, 125, 24, 24], "coin_edge": [177, 125, 24, 4]};                       // name -> [x, y, w, h] in sheet pixels
const AW = 256, AH = 256;
// studio-real style: the sheet redrawn sharp at 8x (asphalt, road paint, the TIPS sign, the note, the quarter)
const PAINT = '#f1f0ea';
const cpaint = {
  coaster_top: (x, r, avg)=>{
    // asphalt: dark aggregate speckle over the grey, then the parking-bay line and PARK in road paint
    for (let i = 0; i < 26000; i++){ const v = Math.random(); x.fillStyle = v < .5 ? `rgba(20,20,20,${Math.random()*.35})` : `rgba(235,235,230,${Math.random()*.22})`;
      const d = r.s*(.15 + Math.random()*.45); x.fillRect(r.x + Math.random()*r.w, r.y + Math.random()*r.h, d, d); }
    grain(x, r.x, r.y, r.w, r.h, .08, 2); },
  coaster_bottom: (x, r)=>grain(x, r.x, r.y, r.w, r.h, .06, 2),
  meter_face: (x, r)=>{ const s = r.s;
    roundRect(x, r.x + 10*s, r.y + 7*s, 26*s, 16*s, 1.2*s); x.fillStyle = '#efefec'; x.fill(); x.lineWidth = .6*s; x.strokeStyle = '#8f8f8c'; x.stroke();
    text(x, 'TIPS', r.x + 23*s, r.y + 15.5*s, 8*s, { col: '#3b3b3b', weight: 700, track: s*.4 });
    roundRect(x, r.x + 9*s, r.y + 27*s, 28*s, 10*s, 1.5*s); x.fillStyle = '#d6d6d3'; x.fill(); x.stroke();
    roundRect(x, r.x + 13*s, r.y + 30.5*s, 20*s, 3*s, 1.2*s); x.fillStyle = '#2b2b2b'; x.fill(); },
  bill: (x, r)=>{ const s = r.s, X = (v)=>r.x + v*s, Y = (v)=>r.y + v*s, ink = '#3e4637';
    x.fillStyle = '#e4e8da'; x.fillRect(r.x, r.y, r.w, r.h); grain(x, r.x, r.y, r.w, r.h, .05);
    // guilloche-style fine lines, then the borders
    x.strokeStyle = 'rgba(80,100,70,.16)'; x.lineWidth = .25*s;
    for (let i = 0; i < 60; i++){ x.beginPath(); for (let u = 0; u <= 160; u += 2){ const v = 40 + Math.sin(u*.09 + i*.21)*(6 + i*.45); u ? x.lineTo(X(u), Y(v)) : x.moveTo(X(u), Y(v)); } x.stroke(); }
    x.strokeStyle = '#6c7863'; x.lineWidth = 1.2*s; x.strokeRect(X(3.5), Y(3.5), 153*s, 73*s); x.lineWidth = .4*s; x.strokeRect(X(5.5), Y(5.5), 149*s, 69*s);
    text(x, '20', X(12), Y(31), 19*s, { col: ink, align: 'left', base: 'alphabetic', weight: 600 });
    text(x, 'TWENTY', X(148), Y(23), 8*s, { col: ink, align: 'right', base: 'alphabetic', weight: 600, track: .4*s });
    text(x, 'TIP NOTE', X(11), Y(69), 7.5*s, { col: ink, align: 'left', base: 'alphabetic', weight: 600, track: .3*s });
    text(x, '20', X(149), Y(71), 21*s, { col: ink, align: 'right', base: 'alphabetic', weight: 600 });
    x.beginPath(); x.ellipse(X(80), Y(40), 14*s, 20*s, 0, 0, 7); x.fillStyle = '#d9dfcc'; x.fill(); x.lineWidth = 1*s; x.strokeStyle = ink; x.stroke();
    x.save(); x.clip(); x.fillStyle = '#6c7863'; x.beginPath(); x.arc(X(80), Y(35), 5.5*s, 0, 7); x.fill();
    x.beginPath(); x.ellipse(X(80), Y(55), 11*s, 9*s, 0, 0, 7); x.fill(); x.restore(); },
  coin: (x, r)=>{ const s = r.s, cx = r.x + r.w/2, cy = r.y + r.h/2;
    const g = x.createRadialGradient(cx - 4*s, cy - 4*s, 1, cx, cy, 12*s); g.addColorStop(0, '#e6e6e3'); g.addColorStop(1, '#a9aaa8');
    x.fillStyle = g; x.fillRect(r.x, r.y, r.w, r.h);
    x.beginPath(); x.arc(cx, cy, 10.5*s, 0, 7); x.lineWidth = .8*s; x.strokeStyle = 'rgba(0,0,0,.25)'; x.stroke();
    text(x, '25', cx, cy + .5*s, 9*s, { col: 'rgba(60,60,60,.85)', weight: 700 }); },
  coin_edge: (x, r)=>{ x.fillStyle = 'rgba(0,0,0,.25)'; for (let u = r.x; u < r.x + r.w; u += r.s*.6) x.fillRect(u, r.y, r.s*.25, r.h); },
  dial: (x, r)=>{ const s = r.s; x.beginPath(); x.arc(r.x + 16*s, r.y + 16*s, 12.5*s, 0, 7); x.fillStyle = 'rgba(255,255,255,.35)'; x.fill(); x.lineWidth = s; x.strokeStyle = 'rgba(0,0,0,.2)'; x.stroke(); },
  dome: (x, r)=>{ const s = r.s; roundRect(x, r.x + 5*s, r.y + 3*s, 38*s, 18*s, 2*s); x.fillStyle = 'rgba(255,255,255,.35)'; x.fill();
    roundRect(x, r.x + 9*s, r.y + 6*s, 30*s, 12*s, 1.5*s); x.fillStyle = '#4a4a4a'; x.fill(); },
};
const atlas = hiAtlas(T, { src: ATLAS_SRC, w: AW, h: AH, scale: 8, rects: R, paint: cpaint, noGrain: ['glass', 'liquid'] });
// pixel rect -> uv rect, inset half a texel so neighbours never bleed in
const uvr = (n)=>{ const [x,y,w,h] = R[n]; return [(x+.5)/AW, 1-(y+h-.5)/AH, (x+w-.5)/AW, 1-(y+.5)/AH]; };
// remap a geometry's own 0..1 UVs into sheet rects, per material group (box faces, cylinder side/caps)
function uv(geo, rects){
  const a = geo.attributes.uv, idx = geo.index, done = new Set();
  const groups = geo.groups.length ? geo.groups : [{start:0, count: idx ? idx.count : a.count, materialIndex:0}];
  for (const g of groups){
    const n = Array.isArray(rects) ? rects[g.materialIndex] : rects; if (!n) continue; const r = uvr(n);
    for (let i = g.start; i < g.start + g.count; i++){
      const v = idx ? idx.getX(i) : i; if (done.has(v)) continue; done.add(v);
      a.setXY(v, r[0] + a.getX(v)*(r[2]-r[0]), r[1] + a.getY(v)*(r[3]-r[1]));
    }
  }
  geo.clearGroups(); return geo;
}
const SNAP = { value: new T.Vector2(160,120) };
function snap(m){ m.onBeforeCompile = sh=>{ sh.uniforms.uSnap = SNAP;
  sh.vertexShader = 'uniform vec2 uSnap;\n' + sh.vertexShader.replace('#include <project_vertex>',
   '#include <project_vertex>\n vec2 sp = gl_Position.xy / gl_Position.w; sp = floor(sp * uSnap + .5) / uSnap; gl_Position.xy = sp * gl_Position.w;'); }; return m; }
const SOLID = snap(new T.MeshLambertMaterial({map:atlas, name:'Atlas'}));
const SOLID2 = snap(new T.MeshLambertMaterial({map:atlas, side:T.DoubleSide, vertexColors:true, name:'AtlasDoubleSided'}));
const CLEAR = snap(new T.MeshLambertMaterial({map:atlas, transparent:true, side:T.DoubleSide, depthWrite:false, name:'AtlasGlass'}));
const LIQ = snap(new T.MeshLambertMaterial({map:atlas, transparent:true, opacity:.6, side:T.DoubleSide, depthWrite:false, name:'AtlasLiquid'}));
// the coaster and the martini (the user's call): matte and unlit, with the light and shade painted on
// as coloured pixels on the atlas's own texel grid, like the blind (see lowpoly.js). The meter, its
// clamp, the $20 and the coins keep the lit atlas materials above.
const PX = { map: atlas, tex: [AW, AH] };
const P_SOLID = pixelMat(T, { ...PX, name: 'AtlasPixel' });
const P_CLEAR = pixelMat(T, { ...PX, transparent: true, side: T.DoubleSide, depthWrite: false, name: 'AtlasGlassPixel' });
const P_LIQ = pixelMat(T, { ...PX, transparent: true, opacity: .6, side: T.DoubleSide, depthWrite: false, name: 'AtlasLiquidPixel' });
// realistic style: each part gets the physical material its atlas cells stand for
const KIND = { coaster_top:'vinyl', coaster_bottom:'vinyl', coaster_side:'vinyl', glass:'glass', liquid:'liquid', pick:'wood',
  olive:'food', pimento:'food', meter_metal:'paint', pole:'paint', collar:'paint', clamp:'metal', dial:'paint', dome:'clearplastic',
  meter_face:'paint', slot:'metal', bill:'paper', coin:'coin', coin_edge:'coin' };
const kindOf = (rects)=>{ const r = [].concat(rects); return KIND[r.find(n=>n !== 'meter_metal') || r[0]] || 'paint'; };
const part = (geo, rects, m=SOLID)=> new T.Mesh(uv(geo, rects), asReal(T, m, kindOf(rects)));

// ---------- scene ----------
const view = document.getElementById('coaster-view');
const renderer = new T.WebGLRenderer({antialias:true, alpha:true, preserveDrawingBuffer:true});
renderer.outputEncoding = T.sRGBEncoding; renderer.setClearColor(new T.Color(0xffffff), 0);
view.prepend(renderer.domElement);
const scene = new T.Scene();
const cam = new T.PerspectiveCamera(30, 1, .1, 200);
scene.add(new T.HemisphereLight(0xffffff, 0xb9b4c8, 1.0));
const sun = new T.DirectionalLight(0xfff4e0, .7); sun.position.set(-6, 14, 9); scene.add(sun);
const rim = new T.DirectionalLight(0xdfe8ff, .25); rim.position.set(8, 4, -10); scene.add(rim);
const model = new T.Group(); model.name = 'ParkTipCoaster'; scene.add(model);

// ---------- coaster: printed pulp board ----------
const S = 10, TH = .32;
const SIDE = 'coaster_side';
const coaster = part(new T.BoxGeometry(S, TH, S), [SIDE, SIDE, 'coaster_top', 'coaster_bottom', SIDE, SIDE], P_SOLID);
coaster.position.y = TH/2; coaster.name = 'Coaster'; model.add(coaster);

// ---------- raised road paint: the border and PARK stand proud of the board, one block per painted texel ----------
// 96x96 mask of the painted texels on coaster_top (rows in base 36), so the blocks sit exactly on the paint.
const PAINT_MASK = "0,0,0,0,0,12vwzoefjlykjgcnpc,25rtzcsv37x52wpbpc,4bjnyplq6fua5tenk0,8n3bxf7gcvokbmtb6o,8ddcoi3ugz6x6rq600,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfsoecusvet5fc0,83ndfsqlt254r9n8ww,83ndfrabmqzpnlrqw0,83ndfr1kamfda7exuo,83ndfra9h6vfz7pza8,83ndfsrd7pwcm0sbmo,83ndfsp8udjlya8928,83ndfqvjyphusior8g,83ndfqwer9r250w7hc,83ndfqwe53jw4smleo,83ndfqw4d4dnwb8ag0,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,83ndfl08l2pa1wmzmo,8ddcoi3ugz6x6rq600,8n3bxf7gcvokbmtb6o,4bjnyplq6fua5tenk0,25rtzcsv37x52wpbpc,12vwzoefjlykjgcnpc,0,0,0,0,0".split(',').map(r=>{ let b = 0n; for (const ch of r) b = b*36n + BigInt(parseInt(ch,36)); return b.toString(2).padStart(96,'0'); });
// studio-real style: the road paint is a crisp decal just proud of the board, drawn at 2048 px
// from the same bay line and lettering, instead of one raised block per texel
const BAY = (()=>{ const row = PAINT_MASK[48], o = row.indexOf('1'); let t = 0; while (row[o + t] === '1') t++; return { o, t }; })();
{
  const PC = document.createElement('canvas'); PC.width = PC.height = 2048;
  const paintDecal = ()=>{ const x = PC.getContext('2d'), st = PC.width/95; x.clearRect(0, 0, 2048, 2048);
    x.strokeStyle = PAINT; x.lineWidth = BAY.t*st; const c = (BAY.o + (BAY.t - 1)/2)*st;
    roundRect(x, c, c, 2048 - 2*c, 2048 - 2*c, (BAY.t + 3)*st); x.stroke();
    text(x, 'PARK', 1024, 20.5*st, 16*st, { col: PAINT, weight: 700, track: st*.8 });
    // worn edges: a few flecks of asphalt show through the paint
    x.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 2500; i++){ x.fillStyle = `rgba(0,0,0,${Math.random()*.7})`; const d = 1 + Math.random()*3; x.fillRect(Math.random()*2048, Math.random()*2048, d, d); }
    x.globalCompositeOperation = 'source-over'; decalTex.needsUpdate = true; };
  const decalTex = new T.CanvasTexture(PC);
  const decalMat = asReal(T, new T.MeshLambertMaterial({ map: decalTex, alphaTest: .35, name: 'RoadPaint' }), 'roadpaint');
  const decal = new T.Mesh(new T.PlaneGeometry(S, S), decalMat); decal.rotation.x = -Math.PI/2; decal.position.y = TH + .006; decal.name = 'RaisedPaint';
  decal.userData.noShadow = true; model.add(decal);
  paintDecal(); loadFont().then(paintDecal);
}

// ---------- martini glass: 6-sided lathe ----------
const glass = new T.Group(); glass.name = 'Martini'; glass.position.set(.7, TH, -.5); model.add(glass);
const prof = [[0,0],[2.15,0],[2.15,.18],[.2,.55],[.2,5.3],[3.15,8.65]].map(p=>new T.Vector2(p[0],p[1]));
const glassMesh = part(new T.LatheGeometry(prof, 6), 'glass', P_CLEAR); glassMesh.renderOrder = 3; glass.add(glassMesh);
const liq = part(new T.LatheGeometry([[0,5.6],[2.3,7.82]].map(p=>new T.Vector2(p[0],p[1])), 6), 'liquid', P_LIQ); liq.renderOrder = 1; glass.add(liq);
const surf = part(new T.CircleGeometry(2.3,6), 'liquid', P_LIQ); surf.rotation.x = -Math.PI/2; surf.position.y = 7.82; surf.renderOrder = 2; glass.add(surf);
const pick = new T.Group(); pick.position.set(-.6,6.7,.35); pick.rotation.set(.15,-.35,-.78); glass.add(pick);
const stick = part(new T.BoxGeometry(.11,5.3,.11), 'pick', P_SOLID); stick.position.y = 2.2; pick.add(stick);
[0.15, 1.15].forEach((y,i)=>{
  const o = part(new T.OctahedronGeometry(.58,0), 'olive', P_SOLID); o.scale.set(1,1.25,1); o.position.y = y; o.rotation.y = i*.7; pick.add(o);
  const pim = part(new T.CylinderGeometry(.22,.22,.08,4), 'pimento', P_SOLID); pim.position.y = y+.62; pick.add(pim);
});

// ---------- corner clamp ----------
const corner = new T.Group(); corner.name = 'CornerClamp'; corner.position.set(-S/2+.62, TH, S/2-.62); model.add(corner);
const clamp = part(new T.BoxGeometry(1.36,.16,1.36), ['meter_metal','meter_metal','clamp','meter_metal','meter_metal','meter_metal']); clamp.position.y = .08; corner.add(clamp);
const lipA = part(new T.BoxGeometry(1.36,.56,.12), 'meter_metal'); lipA.position.set(0,-.12,.74); corner.add(lipA);
const lipB = part(new T.BoxGeometry(.12,.56,1.36), 'meter_metal'); lipB.position.set(-.74,-.12,0); corner.add(lipB);

// ---------- mini parking meter ----------
const meter = new T.Group(); meter.name = 'ParkingMeter'; meter.position.set(-S/2+.62, TH, S/2-.62); meter.rotation.y = .55; model.add(meter);
const pole = part(new T.CylinderGeometry(.17,.21,2.3,4), ['pole','meter_metal','meter_metal']); pole.position.y = 1.3; meter.add(pole);
const collar = part(new T.CylinderGeometry(.44,.24,.35,5), ['collar','meter_metal','meter_metal']); collar.position.y = 2.55; meter.add(collar);
const M = 'meter_metal';
const head = part(new T.BoxGeometry(1.35,1.2,.85), [M, M, M, M, 'meter_face', M]); head.position.y = 3.3; meter.add(head);
const dome = part(new T.CylinderGeometry(.675,.675,.85,3,1,false,0,Math.PI), ['dome', 'dial', M]);
dome.rotation.order = 'ZXY'; dome.rotation.set(Math.PI/2, 0, Math.PI/2); dome.position.y = 3.9; meter.add(dome);
const slot = part(new T.BoxGeometry(.95,.1,.2), 'slot'); slot.position.set(0,4.55,.02); meter.add(slot);
// $20 tip, accordion-folded upright (same size: 6.36 x 3.18 unfolded, local units)
const BL = 6.36, BH = 3.18;
const pleats = [[.099,1,.03,.06,.8,.8],[.06,-1,-.02,.04,.75,.75],[.17,1,.04,.06,.8,.85],[.30,-1,-.03,.05,.62,1],[.055,1,.06,.22,1.05,.78],[.08,1,-.02,-.12,.95,.5],[.236,1,0,.05,1.05,1]]; // [share of length, direction, height nudge, depth step, crease shade left, right]
const bpos = [], buv = [], bidx = [], bcol = [];
let bx = 0, bz = -.14, bu = 0;
pleats.forEach(([len, dir, dy, dz, sl, sr], i)=>{
  const dx = dir*Math.sqrt(Math.max((len*BL)**2 - dz*dz, 0)), nz = bz + dz, u1 = bu + len, y0 = dy, y1 = dy + BH, k = bpos.length/3;
  bpos.push(bx,y0,bz, bx+dx,y0,nz, bx+dx,y1,nz, bx,y1,bz);
  buv.push(bu,0, u1,0, u1,1, bu,1);
  const [ca, cb] = dir > 0 ? [sl, sr] : [sr, sl]; bcol.push(ca,ca,ca, cb,cb,cb, cb,cb,cb, ca,ca,ca);
  bidx.push(k,k+1,k+2, k,k+2,k+3);
  bx += dx; bz = nz; bu = u1;
});
const billGeo = new T.BufferGeometry();
billGeo.setAttribute('position', new T.Float32BufferAttribute(bpos,3)); billGeo.setAttribute('uv', new T.Float32BufferAttribute(buv,2));
billGeo.setAttribute('color', new T.Float32BufferAttribute(bcol,3)); billGeo.setIndex(bidx); billGeo.computeBoundingBox();
const bbx = billGeo.boundingBox; billGeo.translate(-(bbx.min.x+bbx.max.x)/2, -bbx.min.y, -(bbx.min.z+bbx.max.z)/2);
billGeo.computeVertexNormals();
const bill = part(billGeo, 'bill', SOLID2); bill.name = 'TwentyBill'; bill.position.set(0,4.55,.02); bill.rotation.set(-.12,0,.1); meter.add(bill);
meter.scale.setScalar(1.18);

// ---------- insert coin: a quarter slides into the slot on the meter face ----------
const SLOT = new T.Vector3(0, 3.09, .43);                  // the dark slot printed on the face, in meter space
const coinGeo = uv(new T.CylinderGeometry(.2,.2,.05,10), ['coin_edge','coin','coin']);
const coins = []; let paid = 0, clunk = 0, actx = null;
const coinBtn = document.getElementById('coaster-coin');
function clink(){ try {                                    // tiny synthesised clink + drop, no audio files
  actx = actx || new (window.AudioContext || window.webkitAudioContext)(); const t = actx.currentTime;
  [[2600,.0,.12],[3900,.03,.08],[180,.32,.14]].forEach(([f,d,len])=>{ const o = actx.createOscillator(), g = actx.createGain();
    o.type = f > 1000 ? 'triangle' : 'square'; o.frequency.value = f; g.gain.setValueAtTime(.0001, t+d); g.gain.exponentialRampToValueAtTime(f>1000?.08:.05, t+d+.005);
    g.gain.exponentialRampToValueAtTime(.0001, t+d+len); o.connect(g).connect(actx.destination); o.start(t+d); o.stop(t+d+len+.02); }); } catch(e){} }
function insertCoin(){
  const m = new T.Mesh(coinGeo, asReal(T, SOLID, 'coin')); m.castShadow = true; m.name = 'Coin'; meter.add(m);
  coins.push({ m, s: performance.now() }); clink();
}
function stepCoins(now){
  for (let i = coins.length-1; i >= 0; i--){ const c = coins[i], k = (now - c.s)/650;
    if (k >= 1){ meter.remove(c.m); coins.splice(i,1); paid++; clunk = now; ROCK.v += .9; SLOSH.v += .5;
      if (coinBtn) coinBtn.textContent = 'Insert coin · $' + (paid*.25).toFixed(2); continue; }
    // hover in front, then slide flat into the slot
    const a = Math.min(1, k/.45), b = Math.max(0, (k-.45)/.55), e = b*b;
    c.m.position.set(SLOT.x, SLOT.y + .35*(1-a)*(1-a), SLOT.z + 1.1 - .8*a - (.3+.35)*e);
    c.m.rotation.set(0, (1-a)*4, 0); c.m.visible = c.m.position.z > SLOT.z - .3;
  }
  // little shake of the meter when a coin lands
  // the meter rocks on its clamp and the drink sloshes, then both settle (damped springs)
  const dt = Math.min(.05, (now - (stepCoins.last || now))/1000); stepCoins.last = now;
  meter.rotation.z = spring(ROCK, 0, dt, 260, 7);
  spring(SLOSH, 0, dt, 70, 2.2); surf.rotation.set(-Math.PI/2 + SLOSH.x, 0, 0); surf.rotation.y = SLOSH.x*.6;
}
const ROCK = { x: 0, v: 0 }, SLOSH = { x: 0, v: 0 };
if (coinBtn) coinBtn.addEventListener('click', insertCoin);

// ---------- camera views + controls ----------
const ctr = new T.OrbitControls(cam, renderer.domElement);
ctr.enableDamping = true; ctr.target.set(0,3.4,0); ctr.minDistance = 10; ctr.maxDistance = 60; ctr.autoRotateSpeed = 1.4;
const V = { hero:[[17,14.5,26],[-1.3,3.6,.6]], front:[[0,5,30],[0,3.8,0]], top:[[0,32,.01],[0,0,0]], meter:[[-1,7.8,15],[-3.6,4.1,3.6]] };
let tween = null;
function go(k){ const [p,t] = V[k]; tween = {p0:cam.position.clone(), t0:ctr.target.clone(), p:new T.Vector3(...p), t:new T.Vector3(...t), s:performance.now()}; }
cam.position.set(...V.hero[0]);

// ---------- render modes: retro = draw small, then band, dither and grain ----------
let lofi = false, spin = true, LINES = 270;
const rt = new T.WebGLRenderTarget(4,4,{magFilter:T.NearestFilter,minFilter:T.NearestFilter});
const post = new T.ShaderMaterial({ transparent:true, uniforms:{ tD:{value:rt.texture}, uT:{value:0}, uOn:{value:1}, uBg:{value:new T.Vector4(0,0,0,0)}, uRes:{value:new T.Vector2(4,4)} },
  vertexShader:'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }',
  fragmentShader:`uniform sampler2D tD; uniform float uT, uOn; uniform vec4 uBg; uniform vec2 uRes; varying vec2 vUv;
    float bay(vec2 p){ int x=int(mod(p.x,4.)), y=int(mod(p.y,4.)); int i=x+y*4;
      int m[16]; m[0]=0;m[1]=8;m[2]=2;m[3]=10;m[4]=12;m[5]=4;m[6]=14;m[7]=6;m[8]=3;m[9]=11;m[10]=1;m[11]=9;m[12]=15;m[13]=7;m[14]=13;m[15]=5;
      for(int k=0;k<16;k++){ if(k==i) return float(m[k])/16.; } return 0.; }
    float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233))+uT)*43758.5453); }
    void main(){ vec4 c = texture2D(tD, vUv); vec3 col = pow(max(c.rgb,0.), vec3(1./2.2));
      if (uOn > .5){ vec2 px = floor(vUv*uRes);
        col += (hash(px)-.5)*.045;                         // grain
        col = floor(col*15. + bay(px)) / 15.;              // 15-step banding with ordered dither
        col = mix(col, col*vec3(1.02,1.,.97), .6); }       // slight warm tint, like old capture
      // keep the scene's own coverage, so see-through parts (glass, drink) stay see-through against the page
      gl_FragColor = vec4(clamp(col,0.,1.), clamp(c.a,0.,1.)); }`, depthTest:false, depthWrite:false });
const quad = new T.Mesh(new T.PlaneGeometry(2,2), post); const pScene = new T.Scene(); pScene.add(quad); const pCam = new T.Camera();
function size(){ const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return;
  renderer.setPixelRatio(lofi ? LINES/h : Math.min(devicePixelRatio,2)); renderer.setSize(w,h,false);
  const bw = renderer.domElement.width, bh = renderer.domElement.height; rt.setSize(bw,bh); post.uniforms.uRes.value.set(bw,bh);
  SNAP.value.set(lofi ? bw/2 : 4096, lofi ? bh/2 : 4096); post.uniforms.uOn.value = lofi ? 1 : 0;
  renderer.domElement.classList.toggle('px', lofi); cam.aspect = w/h; cam.fov = cam.aspect < 1.3 ? 2*Math.atan(Math.tan(12.5*Math.PI/180)*1.3/cam.aspect)*180/Math.PI : 25; cam.updateProjectionMatrix(); }
function draw(){ if (!lofi){ renderer.render(scene,cam); return; } renderer.setRenderTarget(rt); renderer.render(scene,cam); renderer.setRenderTarget(null); renderer.render(pScene,pCam); }
const ro = new ResizeObserver(size); ro.observe(view);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (reduce){ spin = false; document.getElementById('coaster-spin').setAttribute('aria-pressed','false'); }
ctr.autoRotate = spin;

function loop(now){
  if (ROOT.hidden){ requestAnimationFrame(loop); return; }
  if (tween){ const k = Math.min(1,(now-tween.s)/700), e = k<.5?2*k*k:1-((-2*k+2)**2)/2;
    cam.position.lerpVectors(tween.p0,tween.p,e); ctr.target.lerpVectors(tween.t0,tween.t,e); if(k===1) tween=null; }
  stepCoins(now); ctr.update(); post.uniforms.uT.value = (now*.001)%10; draw(); requestAnimationFrame(loop);
}
realize(T, renderer, scene, { unit: .4, ground: 0 });
document.getElementById('coaster-load').remove(); size(); requestAnimationFrame(loop);

// ---------- click the meter to insert a coin ----------
const ray = new T.Raycaster(), ptr = new T.Vector2(); let downAt = null;
renderer.domElement.addEventListener('pointerdown', e=>{ downAt = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', e=>{
  if (!downAt || Math.hypot(e.clientX-downAt[0], e.clientY-downAt[1]) > 5) return;
  const r = renderer.domElement.getBoundingClientRect(); ptr.set(((e.clientX-r.left)/r.width)*2-1, -((e.clientY-r.top)/r.height)*2+1);
  ray.setFromCamera(ptr, cam); if (ray.intersectObjects(meter.children, true).length) insertCoin(); });

// ---------- buttons ----------
const press = (el,on)=>el.setAttribute('aria-pressed', on);
ROOT.querySelectorAll('[data-v]').forEach(b=>b.addEventListener('click',()=>{
  ROOT.querySelectorAll('[data-v]').forEach(x=>press(x,x===b)); go(b.dataset.v); }));
const gb = document.getElementById('coaster-glass');
gb.addEventListener('click',()=>{ glass.visible = !glass.visible; press(gb, glass.visible); });
const sb = document.getElementById('coaster-spin');
sb.addEventListener('click',()=>{ spin = !spin; ctr.autoRotate = spin; press(sb, spin); });

// back to the default state after every tab change (see RESET_EVENT in useThree), with no easing
window.addEventListener('rtr-reset', ()=>{
  coins.splice(0).forEach(c=>meter.remove(c.m)); paid = 0; clunk = 0; meter.rotation.z = 0; ROCK.x = ROCK.v = SLOSH.x = SLOSH.v = 0; surf.rotation.set(-Math.PI/2, 0, 0);
  if (coinBtn) coinBtn.textContent = 'Insert coin';
  glass.visible = true; press(gb, true);
  if (tween) tween.s = -1e9;
});

// hooks for offline export
window.__coaster = { scene, model, cam, ctr, renderer, glass, go, V, size, draw, rt, post, SNAP, setLines:(n)=>{LINES=n;}, setSpin:(v)=>{spin=v;ctr.autoRotate=v;}, insertCoin };

}
