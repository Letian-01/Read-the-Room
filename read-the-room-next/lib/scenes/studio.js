// The studio-real look: every model keeps its colours, prints and motion; its round parts are made
// smooth (hiPoly) and its surfaces change. Physically based materials (real.js) lit by soft studio light and reflections, with soft
// shadows, and every print and text redrawn sharp.
//
// It is one layer over the scenes, so the scene files stay as they are: useThree hands the scenes a
// three.js whose renderer gives each mesh the physical twin of its material the first time it is
// drawn (and keeps the twin in step with the original, which the scenes go on animating) and sets up
// the studio for each scene, and whose texture loader swaps the pixel-art texture sheets for sharp
// redrawn ones.
import { asReal, realize, hiPoly, studioEnv } from './real';
import { hiAtlas, text, roundRect, grain, loadFont } from './hiatlas';
import { LOWMEM, MAX_TEXTURE } from './lowmem';

// ---------- sharp prints ----------
// each sheet's cells, and the material kind each part takes from the cells it uses
const SHEETS = {
  blind: { w: 512, h: 512,
    rects: {"a0":[0,0,256,21],"b0":[256,0,256,21],"a1":[0,21,256,21],"b1":[256,21,256,21],"a2":[0,42,256,21],"b2":[256,42,256,21],"a3":[0,63,256,21],"b3":[256,63,256,21],"a4":[0,84,256,21],"b4":[256,84,256,21],"a5":[0,105,256,21],"b5":[256,105,256,21],"a6":[0,126,256,21],"b6":[256,126,256,21],"a7":[0,147,256,21],"b7":[256,147,256,21],"a8":[0,168,256,21],"b8":[256,168,256,21],"a9":[0,189,256,21],"b9":[256,189,256,21],"a10":[0,210,256,21],"b10":[256,210,256,21],"a11":[0,231,256,21],"b11":[256,231,256,21],"a12":[0,252,256,21],"b12":[256,252,256,21],"a13":[0,273,256,21],"b13":[256,273,256,21],"a14":[0,294,256,21],"b14":[256,294,256,21],"a15":[0,315,256,21],"b15":[256,315,256,21],"wand":[0,336,16,64],"headrail":[16,336,256,32],"cap":[272,336,32,32],"cord":[304,336,8,32],"headrail_top":[312,336,192,16],"bottomrail":[0,400,192,16],"tassel":[192,400,16,16],"hook":[208,400,16,16]},
    kind: (n)=>n.some(r=>/^[ab]\d/.test(r)) ? 'satin' : n.some(r=>r === 'cord' || r === 'tassel') ? 'cord' : n.some(r=>r === 'hook' || r === 'wand') ? 'plastic' : 'paint' },
  coaster: { w: 256, h: 256,
    rects: {"coaster_top":[0,0,96,96],"meter_face":[97,0,48,48],"pole":[146,0,16,48],"bill":[0,150,160,80],"coaster_bottom":[0,97,32,32],"meter_metal":[33,97,32,32],"clamp":[66,97,32,32],"dial":[99,97,32,32],"glass":[162,150,40,40],"pick":[244,150,6,32],"dome":[174,97,48,24],"collar":[223,97,32,16],"liquid":[203,150,20,20],"olive":[224,150,12,12],"coaster_side":[34,130,96,8],"pimento":[237,150,6,6],"slot":[140,130,8,8],"coin":[151,125,24,24],"coin_edge":[177,125,24,4]},
    kind: (n)=>{ const K = { coaster_top: 'vinyl', coaster_bottom: 'vinyl', coaster_side: 'vinyl', glass: 'glass', liquid: 'liquid', pick: 'wood',
      olive: 'food', pimento: 'food', clamp: 'metal', slot: 'metal', dome: 'clearplastic', bill: 'paper', coin: 'coin', coin_edge: 'coin' };
      return K[n.find(r=>r !== 'meter_metal') || n[0]] || 'paint'; } },
  switch: { w: 256, h: 256,
    rects: {"plate_front":[0,0,150,252],"recess":[151,0,32,64],"lever_on":[184,0,32,64],"lever_off":[151,98,32,64],"plate_side":[151,65,32,32],"plate_back":[184,65,32,32],"screw":[217,65,32,32],"lever_side":[217,0,32,16],"rim":[217,17,16,16]},
    kind: (n)=>n.includes('screw') ? 'metal' : 'plastic' },
};

// the blind's lines, as the blind scene has just written them into the page
const lines = (id)=>[...document.querySelectorAll(`#${id} li`)].map(l=>l.textContent);

function blindPrint(T){
  const L = window.__blindLines || {}, paint = {};
  const A = L.a || lines('blind-ta'), B = L.b || lines('blind-tb');
  // vinyl slat: a soft band of light along its curved crown, a little grain, and the line printed on it
  const slat = (side, i)=>(x, r)=>{
    const g = x.createLinearGradient(0, r.y, 0, r.y + r.h);
    g.addColorStop(0, 'rgba(0,0,0,.06)'); g.addColorStop(.45, 'rgba(255,255,255,.10)'); g.addColorStop(1, 'rgba(0,0,0,.08)');
    x.fillStyle = g; x.fillRect(r.x, r.y, r.w, r.h); grain(x, r.x, r.y, r.w, r.h, .025);
    const t = (side === 'a' ? A : B)[i] || '', size = r.h*.56, cx = r.x + r.w/2, cy = r.y + r.h*.53;
    if (side === 'a'){ text(x, t, cx + r.s*.25, cy + r.s*.3, size, { col: 'rgba(0,0,0,.28)' }); text(x, t, cx, cy, size, { col: '#fbfbfa' }); }
    else text(x, t, cx, cy, size, { col: '#1d1d1d' });
  };
  for (let i = 0; i < 16; i++){ paint['a' + i] = slat('a', i); paint['b' + i] = slat('b', i); }
  paint.headrail = (x, r)=>{ grain(x, r.x, r.y, r.w, r.h, .03);
    const lx = r.x + 70*r.s, ly = r.y + 9*r.s, lw = 116*r.s, lh = 12*r.s;
    roundRect(x, lx, ly, lw, lh, 1.5*r.s); x.fillStyle = 'rgba(0,0,0,.08)'; x.fill();
    text(x, 'READ BETWEEN THE LINES', lx + lw/2, ly + lh/2 + r.s*.3, 6.2*r.s, { col: '#666', weight: 700, track: r.s*.6 }); };
  paint.cap = (x, r)=>{ x.beginPath(); x.arc(r.x + r.w/2, r.y + r.h/2, 3.2*r.s, 0, 7); x.fillStyle = 'rgba(0,0,0,.18)'; x.fill(); };
  paint.wand = (x, r)=>{ const g = x.createLinearGradient(r.x, 0, r.x + r.w, 0);
    g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.35, 'rgba(255,255,255,.45)'); g.addColorStop(.6, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(r.x, r.y, r.w, r.h); };
  paint.cord = (x, r)=>{ x.strokeStyle = 'rgba(0,0,0,.12)'; x.lineWidth = r.s*.5; for (let y = r.y; y < r.y + r.h; y += r.s*1.6){ x.beginPath(); x.moveTo(r.x, y); x.lineTo(r.x + r.w, y + r.s); x.stroke(); } };
  paint.tassel = paint.cord;
  return sheet(hiAtlas(T, { src: '/textures/blind-atlas.png', w: 512, h: 512, scale: 6, rects: SHEETS.blind.rects, paint }), 'blind');
}

const ROAD = '#f1f0ea';
function coasterPrint(T){
  const paint = {
    // asphalt: dark aggregate speckle, then the parking bay and PARK in worn road paint, as vector shapes
    // (the board spans the texel centres 0 to 95 of this cell)
    coaster_top: (x, r)=>{ const s = r.s, X = (v)=>(.5 + v)*s, c = 6.5;
      for (let i = 0; i < 26000; i++){ const v = Math.random(); x.fillStyle = v < .5 ? `rgba(20,20,20,${Math.random()*.35})` : `rgba(235,235,230,${Math.random()*.22})`;
        const d = s*(.15 + Math.random()*.45); x.fillRect(r.x + Math.random()*r.w, r.y + Math.random()*r.h, d, d); }
      grain(x, r.x, r.y, r.w, r.h, .08, 2);
      x.save(); x.translate(r.x, r.y);
      x.strokeStyle = ROAD; x.lineWidth = 4*s; roundRect(x, X(c), X(c), (95 - 2*c)*s, (95 - 2*c)*s, 7*s); x.stroke();
      text(x, 'PARK', X(47.5), X(21.3), 15.5*s, { col: ROAD, weight: 700, track: s*.8 });
      // worn edges: a few flecks of asphalt show through the paint
      for (let i = 0; i < 1800; i++){ x.fillStyle = `rgba(110,110,108,${Math.random()*.6})`; const d = s*(.1 + Math.random()*.3); x.fillRect(Math.random()*r.w, Math.random()*r.h*.3, d, d); }
      x.restore(); },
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
  return sheet(hiAtlas(T, { src: '/textures/coaster-atlas.png', w: 256, h: 256, scale: 8, rects: SHEETS.coaster.rects, paint,
    twoTone: { coaster_top: { level: .7, base: true } }, noGrain: ['glass', 'liquid'] }), 'coaster');
}

const WORDS = (x, a, b, cx, cy, s, col)=>{ text(x, a, cx - 7*s, cy, 21*s, { col, align: 'right' }); text(x, b, cx + 7*s, cy, 21*s, { col, align: 'left' }); };
function switchPrint(T){
  // the words sit either side of the screws, on the plate's centre line 55.4 and 196.6 sheet px down
  const paint = {
    plate_front: (x, r)=>{ const s = r.s; WORDS(x, 'Light', 'Mode', r.x + 75*s, r.y + 55.4*s, s, '#262626'); WORDS(x, 'Dark', 'Mode', r.x + 75*s, r.y + 196.6*s, s, '#dcdcda'); },
    lever_on: (x, r)=>text(x, 'ON', r.x + 16*r.s, r.y + 15*r.s, 7*r.s, { col: '#9a9a98', track: r.s*.3 }),
    lever_off: (x, r)=>text(x, 'OFF', r.x + 16*r.s, r.y + 15*r.s, 7*r.s, { col: '#9a9a98', track: r.s*.3 }),
    screw: (x, r)=>{ const s = r.s, cx = r.x + 16*s, cy = r.y + 16*s;
      const g = x.createRadialGradient(cx - 5*s, cy - 5*s, 1, cx, cy, 15*s); g.addColorStop(0, '#f4f4f2'); g.addColorStop(1, '#b9b9b6');
      x.fillStyle = g; x.fillRect(r.x, r.y, r.w, r.h);
      x.fillStyle = '#3a3a3a'; x.fillRect(cx - 1.6*s, r.y + 3*s, 3.2*s, r.h - 6*s); },
    recess: (x, r)=>{ const g = x.createLinearGradient(0, r.y, 0, r.y + r.h); g.addColorStop(0, 'rgba(0,0,0,.35)'); g.addColorStop(.5, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.35)'); x.fillStyle = g; x.fillRect(r.x, r.y, r.w, r.h); },
  };
  return sheet(hiAtlas(T, { src: '/textures/switch-atlas.png', w: 256, h: 256, scale: 8, rects: SHEETS.switch.rects, paint }), 'switch');
}

// the glow-in-the-dark layer, with the same words in the same place as the redrawn Dark Mode
// (plate 5.18 x 8.68 over a 150 x 252 px cell; the glow plane is 5 x 1.3, 2.43 below centre)
function switchGlow(T){
  const SC = 8, GPX = 5/5.18*150, GPY = 1.3/8.68*252, c = document.createElement('canvas');
  c.width = Math.round(GPX*SC); c.height = Math.round(GPY*SC);
  const tex = new T.CanvasTexture(c); tex.encoding = T.sRGBEncoding;
  const paint = ()=>{ const x = c.getContext('2d'); x.clearRect(0, 0, c.width, c.height);
    const cx = c.width/2, cy = (196.6 - (126 + 2.43/8.68*252 - GPY/2))*SC;
    x.shadowColor = 'rgba(125,255,90,.9)'; x.shadowBlur = 6*SC; WORDS(x, 'Dark', 'Mode', cx, cy, SC, '#9dff7a');
    x.shadowBlur = 0; WORDS(x, 'Dark', 'Mode', cx, cy, SC, '#c9ffb4'); tex.needsUpdate = true; };
  paint(); loadFont().then(paint); return tex;
}

const sheet = (tex, key)=>{ tex.userData.sheet = key; return tex; };
const PRINTS = { '/textures/blind-atlas.png': blindPrint, '/textures/coaster-atlas.png': coasterPrint,
  '/textures/switch-atlas.png': switchPrint, '/textures/switch-glow.png': switchGlow };

// Several scenes paint a print on a large canvas, then shrink it onto a small one for the old pixel
// look. Remember which large canvas each small one was shrunk from, and print from the large one.
if (typeof window !== 'undefined'){
  const draw = CanvasRenderingContext2D.prototype.drawImage;
  CanvasRenderingContext2D.prototype.drawImage = function(src, ...a){
    const dst = this.canvas;
    if (src instanceof HTMLCanvasElement && src !== dst && src.width > dst.width && src.height > dst.height){
      const full = a.length === 4 ? a[0] <= 0 && a[1] <= 0 && a[2] >= dst.width && a[3] >= dst.height
        : a.length === 8 ? a[4] <= 0 && a[5] <= 0 && a[6] >= dst.width && a[7] >= dst.height : false;
      if (full) dst.__hi = src.__hi || src;
    }
    return draw.call(this, src, ...a);
  };
}
function hiRes(T, t){
  if (!t || !t.image) return;
  if (t.image.__hi && t.image !== t.image.__hi){ t.image = t.image.__hi; t.needsUpdate = true; }
  if (t.isCanvasTexture && t.magFilter === T.NearestFilter){
    t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; }
}

// ---------- which surface each part is ----------
const BY_NAME = {
  Embroidery: 'silk', Cotton: 'silk', Silhouette: 'clay',
  GreySteel: 'paint', GreyTrim: 'paint', BlackTrim: 'paint', Flag: 'enamel', ClearTub: 'clearplastic', ClearLid: 'frosted',
  AdhesivePad: 'foam', LogSheet: 'paper', Label: 'paper', Pencil: 'wood', Lead: 'graphite', Gasket: 'rubber',
  Shaft: 'metal', WhitePlastic: 'plastic', CanopyTop: 'nylon', Rib: 'darkmetal',
  MatPrint: 'fur', MatPile: 'fur', MatBacking: 'rubber',
  JarGlass: 'glass', CookieBanner: 'vinyl', Cookie: 'clay', ChocolateChip: 'clay',
  PhoneBody: 'plastic', PhoneTrim: 'plastic', PhoneCord: 'plastic', PhoneFeet: 'rubber', Chrome: 'metal', LetterPlate: 'satin',
  MugGlaze: 'ceramic', MugPrint: 'ceramic',
  PodWhite: 'ceramic', PodCable: 'satin', PodGrille: 'darkmetal', PodWell: 'plastic', PodPin: 'metal',
  GumCase: 'clearplastic', GumFoil: 'photofoil', GumFoilFront: 'stampfoil', GumFoilInk: 'foilink', GumPaper: 'paper', Gum: 'clay', GumPrint: 'clay', GumLabel: 'paper', GumInsert: 'board',
};
// a part printed from a texture sheet: the kind of the sheet cells its uvs fall in
function sheetKind(mesh, mat){
  const S = SHEETS[mat.map?.userData?.sheet]; if (!S) return null;
  const uv = mesh.geometry.attributes.uv; if (!uv) return null;
  const names = new Set(), step = Math.max(1, Math.floor(uv.count/400));
  for (let i = 0; i < uv.count; i += step){
    const px = uv.getX(i)*S.w, py = (1 - uv.getY(i))*S.h;
    for (const [n, [x, y, w, h]] of Object.entries(S.rects)) if (px >= x && px <= x + w && py >= y && py <= y + h){ names.add(n); break; }
  }
  return names.size ? S.kind([...names]) : null;
}
function kindOf(mesh, mat){
  if (/^FurShell/.test(mat.name)) return 'fur';
  return sheetKind(mesh, mat) || BY_NAME[mat.name] || 'plastic';
}

// ---------- each scene's studio ----------
//   unit: inches per scene unit; ground: a floor that takes the shadows; wall: a wall behind (switch)
const STAGES = [
  [(s)=>s.getObjectByName('Slat01'), { unit: 3, ground: false }],
  [(s)=>s.getObjectByName('Coaster'), { unit: .4, ground: 0 }],
  [(s)=>s.getObjectByName('WallPlate'), { unit: .53, ground: false, wall: 'behind' }],
  [(s)=>s.getObjectByName('PlushMat'), { unit: 2.5, ground: 0 }],
  [(s)=>s.getObjectByName('PillowTop'), { unit: 2, ground: 0 }],
  [(s)=>s.getObjectByName('FlagBlade'), { unit: 1, ground: 0 }],
  [(s)=>s.getObjectByName('CanopyTop'), { unit: 1, ground: false }],
  [(s)=>s.getObjectByName('CookieJar'), { unit: 1, ground: 0 }],
  [(s)=>s.getObjectByName('FingerWheel'), { unit: 1, ground: 0 }],
  [(s)=>s.getObjectByName('PleaseHoldMug'), { unit: 1, ground: 0 }],
  [(s)=>s.getObjectByName('DecorPods'), { unit: 1, ground: 0 }],
  [(s)=>s.getObjectByName('TellMeGum'), { unit: 1, ground: 0 }],
];

// On phones: the renderer's own WebGL context, without multisampling, and reporting a smaller largest texture,
// so three.js scales every bigger print down to it as it uploads (it reads that size once, as the renderer starts)
// On phones, only the viewers someone can see keep a WebGL context: every viewer has one, and all of them at
// once is more graphics memory than iOS gives a page. A viewer that hasn't been needed for RELEASE_MS gives its
// context up (the browser frees all its buffers and textures); when it is needed again it gets it back, and
// three.js uploads everything again. Until it has drawn, its canvas carries data-idle, and the shop cards keep
// their last picture instead of copying the blank canvas.
const RELEASE_MS = 1500;
const VIEWERS = new Set();
function onScreen(canvas){
  const prod = canvas.closest('.prod');
  if (!prod) return true;                                   // not a product viewer: always drawn
  if (prod.hidden) return false;
  if (!prod.classList.contains('offstage')) return true;   // its own product page
  if (canvas.dataset.hires) return true;                    // on the welcome page's stage
  // drawn off screen for its shop card: needed while the card is on screen, or half a screen from it
  const card = document.querySelector(`#p-shop:not([hidden]) canvas[data-src="${prod.id.slice(2)}"]`);
  if (!card) return false;
  const r = card.getBoundingClientRect(), m = innerHeight*.5;
  return r.width > 0 && r.bottom > -m && r.top < innerHeight + m;
}
if (typeof window !== 'undefined' && LOWMEM) setInterval(()=>{
  const now = performance.now();
  VIEWERS.forEach((v)=>{
    if (v.state === 'live' && now - v.seen > RELEASE_MS){ v.state = 'losing'; v.at = now; v.renderer.domElement.dataset.idle = ''; v.renderer.forceContextLoss(); }
    // if the browser never answers a loss or a restore, go by the context itself and ask again
    else if ((v.state === 'losing' || v.state === 'back') && now - v.at > 2000){
      const gl = v.renderer.getContext(); v.at = now;
      if (!gl.isContextLost()) v.state = 'live'; else v.state = 'gone';
    }
  });
}, 500);

function lowMemContext(opts){
  if (opts.context) return opts;
  const canvas = opts.canvas || document.createElement('canvas');
  const attrs = { alpha: !!opts.alpha, depth: opts.depth !== false, stencil: opts.stencil !== false, antialias: false,
    premultipliedAlpha: opts.premultipliedAlpha !== false, preserveDrawingBuffer: !!opts.preserveDrawingBuffer,
    powerPreference: opts.powerPreference || 'default', failIfMajorPerformanceCaveat: !!opts.failIfMajorPerformanceCaveat };
  const gl = canvas.getContext('webgl2', attrs) || canvas.getContext('webgl', attrs);
  if (!gl) return { ...opts, antialias: false };
  const get = gl.getParameter.bind(gl);
  gl.getParameter = (p)=>p === gl.MAX_TEXTURE_SIZE ? Math.min(get(p), MAX_TEXTURE) : get(p);
  return { ...opts, canvas, context: gl, antialias: false };
}

export function studioT(THREE){
  class TextureLoader extends THREE.TextureLoader {
    load(url, ...rest){ const p = PRINTS[url]; return p ? p(THREE) : super.load(url, ...rest); }
  }

  const twins = new WeakMap();   // scene -> its stage
  function twin(mesh, o){
    const lit = o.isMeshLambertMaterial || o.isMeshPhongMaterial || o.isMeshStandardMaterial || (o.isMeshBasicMaterial && o.userData?.bake);
    if (!lit || o.userData?.realOf) return null;
    const m = asReal(THREE, o, kindOf(mesh, o));
    m.userData.realOf = o; return m;
  }
  // the scenes keep animating their own materials (fades, colours, prints): mirror that onto the twins
  function sync(m){
    const o = m.userData.realOf;
    hiRes(THREE, o.map); hiRes(THREE, o.alphaMap);
    if (m.opacity !== o.opacity) m.opacity = o.opacity;
    if (m.visible !== o.visible) m.visible = o.visible;
    if (m.map !== o.map){ m.map = o.map; m.needsUpdate = true; }
    if (!m.color.equals(o.color)) m.color.copy(o.color);
  }

  function prepare(renderer, scene){
    const made = [];
    scene.traverse((o)=>{
      if (!o.isMesh || !o.material) return;
      // the coaster's raised pixel blocks of road paint: the paint is printed as vector shapes instead
      if (o.name === 'RaisedPaint'){ o.visible = false; return; }
      const one = (mat)=>{
        if (mat.userData?.realOf){ sync(mat); return mat; }
        hiRes(THREE, mat.map);
        const m = twin(o, mat); if (!m) return mat;
        sync(m); made.push(m); return m;
      };
      if (Array.isArray(o.material)){ const n = o.material.map(one); if (n.some((m, i)=>m !== o.material[i])) o.material = n; }
      else { const n = one(o.material); if (n !== o.material) o.material = n; }
    });
    let st = twins.get(scene);
    if (!st && made.length){
      const found = STAGES.find(([is])=>is(scene));
      if (!found){ twins.set(scene, null); return null; }
      // shadows stay on the model itself: no floor or wall catches a shadow outside it
      const opts = { ...found[1], ground: false, wall: null };
      st = { stage: realize(THREE, renderer, scene, opts), base: null };
      twins.set(scene, st);
    } else if (st) made.forEach((m)=>st.stage.adopt(m));
    return st;
  }

  // (three.js sets render on each renderer in its constructor, so wrap it there)
  class WebGLRenderer extends THREE.WebGLRenderer {
    constructor(opts = {}, ...rest){
      // on phones, no multisampling (it multiplies every canvas's memory) and textures at most MAX_TEXTURE (see lowmem.js)
      super(LOWMEM ? lowMemContext(opts) : opts, ...rest); const render = this.render, setPixelRatio = this.setPixelRatio;
      // a canvas marked data-hires (the welcome page's product) renders at that many times its usual resolution
      this.setPixelRatio = (v)=>{
        const hi = Number(this.domElement.dataset.hires) || 1;
        let r = v*hi;
        // on phones: the shop cards' off-screen canvases at 1.5x, the product on stage (or on the welcome page) at most 2x
        if (LOWMEM) r = Math.min(r, hi === 1 && this.domElement.closest('.prod.offstage') ? 1.5 : 2);
        return setPixelRatio.call(this, r);
      };
      let v = null;
      if (LOWMEM){
        // state: live -> losing (asked to give the context up) -> gone (it has) -> back (asked for it again) -> live
        v = { renderer: this, seen: performance.now(), state: 'live', scenes: new Set() };
        VIEWERS.add(v); this.domElement.dataset.idle = '';
        this.domElement.addEventListener('webglcontextlost', ()=>{ v.state = 'gone'; });
        // three.js builds its state again as the context comes back; the studio reflections are a render target, so make them again
        this.domElement.addEventListener('webglcontextrestored', ()=>{
          v.state = 'live'; v.scenes.forEach((sc)=>{ sc.environment = studioEnv(THREE, this); });
        });
      }
      this.render = (scene, cam)=>{
        if (v){
          if (!onScreen(this.domElement)) return;
          v.seen = performance.now();
          // the context can only be asked back once it is gone (the browser fires webglcontextlost a moment after it is given up)
          if (v.state !== 'live'){ if (v.state === 'gone'){ v.state = 'back'; v.at = performance.now(); this.forceContextRestore(); } return; }
        }
        const st = scene && scene.isScene ? prepare(this, scene) : null;
        if (v && st) v.scenes.add(scene);
        if (st){
          // the reflections dim with the scene's own lights (the switch's dark mode)
          let sum = 0; scene.traverse((l)=>{ if ((l.isHemisphereLight || l.isDirectionalLight) && !l.userData.stage) sum += l.intensity; });
          if (st.base === null) st.base = sum;
          const k = st.base ? Math.min(1, sum/st.base) : 1;
          if (k !== st.k){ st.k = k; st.stage.setEnv(k); }
        }
        const out = render.call(this, scene, cam);
        if (v && !this.getRenderTarget()) delete this.domElement.dataset.idle;
        return out;
      }; }
  }

  if (typeof window !== "undefined") loadFont();
  // the studio-real models: every round part smooth and high-detail
  return { ...hiPoly(THREE), TextureLoader, WebGLRenderer };
}
