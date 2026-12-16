// Umbrella (RTR-OBJ-03, "Get the forecast in real time."): a plain white stick umbrella whose
// underside is a live weather app's screen, after the user's reference image.
// The screen lives only on the inside face of the canopy, so it shows only while the umbrella is
// open; folded, the white outside wraps round it. The canopy is one parametric mesh of eight gores
// that the open / close control morphs, with the runner and stretchers following along the shaft.
// Low-poly and low-res like the blind: few facets, and matte surfaces that ignore the scene light;
// all the light and shade is painted on as coloured pixels, over a small pixelated forecast print.
// Units are inches; the handle's lowest point is near y = 0 and the tip at y = 37.
import { pixelMat, matte } from './lowpoly';
import { spring as springStep } from './real';

export function initUmbrella(T) {
const ROOT = document.getElementById('p-umbrella');
const view = document.getElementById('umbrella-view');

// ---------- the forecast app: a live screen on the underside, painted large, shrunk to texel size ----------
// It reads as a working weather app, not a print: it glows (unlit), keeps time to the second, the radar
// sweeps, rain falls on the icons, countdowns run down, and a tap on a card presses it and flips °C / °F.
const canvas = (w, h)=>{ const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const nearest = (t)=>{ t.magFilter = T.NearestFilter; t.minFilter = T.NearestFilter; t.generateMipmaps = false; t.encoding = T.sRGBEncoding; return t; };
const FONT = '"RTR Myriad", "Myriad Pro", Helvetica, Arial, sans-serif';
const S = 2048, PBig = canvas(S, S), PSmall = canvas(768, 768), printMap = nearest(new T.CanvasTexture(PSmall));
const GORES = 8, WEDGE = 2*Math.PI/GORES, TIP = S*.49;   // a rib tip sits TIP px from the print's centre

const NAVY = '#16233a', DEEP = '#0d1626', CARD = 'rgba(255,255,255,.07)', EDGE = 'rgba(255,255,255,.16)', BAR = 'rgba(255,255,255,.14)',
  INK = '#f7f7f7', DIM = '#a9bbd2', SKY = '#6da0c6', SUN = '#f2c94c', LIVE = '#7fc29b';

// app state: units, the card last tapped, and the clock the countdowns run from
const app = { unit: 'C', tap: -1, tapAt: -1e9, t0: Date.now() };
const RAIN_AT = app.t0 + 12*60e3, DRY_AT = app.t0 + 52*60e3;   // rain arrives in 12 min and stops 40 min later
const deg = (c)=>`${Math.round(app.unit === 'C' ? c : c*9/5 + 32)}°`;
const mins = (ms)=>Math.max(0, Math.ceil(ms/60e3));

// a few weather icons, drawn round (0, 0) at size s; ph animates the rain
function cloud(x, s, col = INK){ x.fillStyle = col; x.beginPath();
  x.arc(-s*.28, s*.08, s*.24, 0, 7); x.arc(s*.02, -s*.08, s*.32, 0, 7); x.arc(s*.32, s*.1, s*.22, 0, 7);
  x.rect(-s*.28, s*.08, s*.6, s*.24); x.fill(); }
function sun(x, s){ x.fillStyle = SUN; x.strokeStyle = SUN; x.lineWidth = s*.08;
  x.beginPath(); x.arc(0, 0, s*.24, 0, 7); x.fill();
  for (let i = 0; i < 8; i++){ const a = i*Math.PI/4; x.beginPath(); x.moveTo(Math.cos(a)*s*.34, Math.sin(a)*s*.34); x.lineTo(Math.cos(a)*s*.46, Math.sin(a)*s*.46); x.stroke(); } }
function drops(x, s, n, ph){ x.strokeStyle = SKY; x.lineWidth = s*.08; x.lineCap = 'round';
  for (let i = 0; i < n; i++){ const dx = (i - (n - 1)/2)*s*.24, f = (ph*1.6 + i*.37) % 1, y = s*(.36 + f*.3);
    x.globalAlpha = 1 - f*.8; x.beginPath(); x.moveTo(dx + s*.04, y); x.lineTo(dx - s*.04, y + s*.16); x.stroke(); }
  x.globalAlpha = 1; x.lineCap = 'butt'; }
function icon(x, kind, cx, cy, s, ph = 0){
  x.save(); x.translate(cx, cy - s*.08);
  if (kind === 'sun') sun(x, s);
  else if (kind === 'part'){ x.save(); x.translate(-s*.16, -s*.14); sun(x, s*.8); x.restore(); x.translate(s*.06, s*.06); cloud(x, s*.85); }
  else if (kind === 'cloud') cloud(x, s, '#c9d4e2');
  else { cloud(x, s*.9, '#c9d4e2'); drops(x, s, kind === 'heavy' ? 4 : 3, ph); }
  x.restore(); }

// text and UI helpers
const font = (px, w = '')=>`${w} ${px}px ${FONT}`;
function text(x, str, px, X, Y, { col = INK, align = 'left', w = '' } = {}){ x.font = font(px, w); x.fillStyle = col; x.textAlign = align; x.textBaseline = 'alphabetic'; x.fillText(str, X, Y); }
function head(x, str, X, Y, glyph){ x.fillStyle = DIM; if (glyph){ x.beginPath(); x.arc(X + 8, Y - 9, 7, 0, 7); x.fill(); X += 24; } text(x, str.toUpperCase(), 24, X, Y, { col: DIM }); }
function card(x, i, X, Y, w, h){
  // a frosted card; the one just tapped lights up for a moment, like a pressed button
  const k = i === app.tap ? Math.max(0, 1 - (performance.now() - app.tapAt)/600) : 0;
  x.fillStyle = CARD; x.strokeStyle = EDGE; x.lineWidth = 3;
  x.beginPath(); x.roundRect(X, Y, w, h, 30); x.fill(); x.stroke();
  if (k){ x.fillStyle = `rgba(109,160,198,${.35*k})`; x.fill(); }
}
const two = (n)=>String(n).padStart(2, '0');
const hm = (d)=>`${two(d.getHours())}:${two(d.getMinutes())}`;
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// eight cards, one per gore, each in a box BW x BH whose top edge faces the canopy's centre
const BW = 370, BH = 440;
const PANELS = [
  // 1. now, with the live clock
  (x, d, ph)=>{ card(x, 0, 0, 0, BW, BH);
    x.fillStyle = LIVE; x.globalAlpha = .55 + .45*Math.sin(ph*Math.PI*2); x.beginPath(); x.arc(36, 43, 8, 0, 7); x.fill(); x.globalAlpha = 1;
    text(x, 'LIVE', 24, 52, 52, { col: LIVE }); text(x, `${hm(d)}:${two(d.getSeconds())}`, 24, BW - 28, 52, { col: DIM, align: 'right' });
    text(x, 'My Location', 34, 28, 104);
    text(x, deg(14), 160, 22, 262); icon(x, 'rain', 300, 190, 96, ph);
    text(x, d < RAIN_AT ? 'Cloudy, rain soon' : 'Light rain', 38, 28, 318); text(x, `H:${deg(16)}  L:${deg(9)}`, 32, 28, 364, { col: DIM });
    text(x, `Tap for °${app.unit === 'C' ? 'F' : 'C'}`, 24, 28, 412, { col: SKY }); },
  // 2. hourly, from this hour on
  (x, d, ph)=>{ card(x, 1, 0, 0, BW, BH);
    head(x, 'Hourly forecast', 28, 52, true);
    text(x, `Rain until about ${two((d.getHours() + 2) % 24)}:00`, 28, 28, 96);
    x.fillStyle = EDGE; x.fillRect(28, 116, BW - 56, 2);
    const kinds = ['rain', 'rain', 'heavy', 'rain', 'cloud'], pc = ['80%', '90%', '95%', '60%', ''], tc = [14, 14, 13, 12, 12];
    x.fillStyle = BAR; x.beginPath(); x.roundRect(30, 126, 52, 246, 26); x.fill();
    for (let i = 0; i < 5; i++){ const cx = 56 + i*64;
      text(x, i ? two((d.getHours() + i) % 24) : 'Now', 26, cx, 164, { align: 'center' });
      icon(x, kinds[i], cx, 228, 52, ph + i*.2); text(x, pc[i], 22, cx, 292, { col: SKY, align: 'center' });
      text(x, deg(tc[i]), 32, cx, 348, { align: 'center' }); }
    // how far into this hour we are
    x.fillStyle = BAR; x.fillRect(28, 400, BW - 56, 6); x.fillStyle = SKY; x.fillRect(28, 400, (BW - 56)*d.getMinutes()/60, 6); },
  // 3. seven days, from today
  (x, d)=>{ card(x, 2, 0, 0, BW, BH); head(x, '7-day forecast', 28, 50, true);
    const rows = [['rain', 9, 16], ['rain', 8, 13], ['heavy', 7, 12], ['cloud', 6, 11], ['part', 4, 10], ['sun', 3, 9], ['part', 5, 11]];
    rows.forEach(([k, lo, hi], i)=>{ const y = 104 + i*50;
      text(x, i ? DAYS[(d.getDay() + i) % 7] : 'Today', 28, 28, y + 10);
      icon(x, k, 132, y, 34);
      text(x, deg(lo), 26, 190, y + 10, { col: DIM, align: 'right' });
      x.fillStyle = BAR; x.beginPath(); x.roundRect(200, y - 2, 106, 8, 4); x.fill();
      const a = 200 + (lo - 2)/15*106, b = 200 + (hi - 2)/15*106; x.fillStyle = hi > 12 ? SUN : SKY; x.beginPath(); x.roundRect(a, y - 2, b - a, 8, 4); x.fill();
      if (!i){ x.fillStyle = INK; x.beginPath(); x.arc(200 + 12/15*106, y + 2, 8, 0, 7); x.fill(); }    // today: the temperature now
      text(x, deg(hi), 26, 350, y + 10, { align: 'right' }); }); },
  // 4. radar: a sweeping beam over drifting rain
  (x, d, ph, ms)=>{ card(x, 3, 0, 0, BW, BH); head(x, 'Rain radar', 28, 52, true);
    const cx = BW/2, cy = 222, R0 = 130, drift = (ms/1000 % 60)/60;
    x.save(); x.beginPath(); x.arc(cx, cy, R0, 0, 7); x.clip();
    x.fillStyle = DEEP; x.fillRect(0, 80, BW, 300);
    x.strokeStyle = '#26395a'; x.lineWidth = 6; x.beginPath(); x.moveTo(40, 300); x.bezierCurveTo(120, 240, 200, 330, 340, 180); x.stroke();
    const blob = (bx, by, r, c)=>{ x.fillStyle = c; x.beginPath(); for (let i = 0; i < 9; i++){ const a = i/9*Math.PI*2, rr = r*(.7 + .3*Math.sin(i*2.3 + bx*.01)); x.lineTo(bx + Math.cos(a)*rr, by + Math.sin(a)*rr*.75); } x.fill(); };
    const ox = 60 - drift*60, oy = -30 + drift*30;    // the storm moves in from the north-west
    blob(140 - ox, 200 - oy, 70, '#4f8fbf'); blob(150 - ox, 205 - oy, 44, '#7fc29b'); blob(160 - ox, 210 - oy, 22, SUN); blob(250 - ox, 270 - oy, 40, '#4f8fbf'); blob(255 - ox, 268 - oy, 18, '#7fc29b');
    // the sweep: a bright line trailing a fading wedge
    const a = ms/1000*Math.PI*.8;
    for (let k = 0; k < 10; k++){ x.fillStyle = `rgba(127,194,155,${.16*(1 - k/10)})`; x.beginPath(); x.moveTo(cx, cy); x.arc(cx, cy, R0, a - (k + 1)*.07, a - k*.07); x.fill(); }
    x.strokeStyle = LIVE; x.lineWidth = 3; x.beginPath(); x.moveTo(cx, cy); x.lineTo(cx + Math.cos(a)*R0, cy + Math.sin(a)*R0); x.stroke();
    x.restore();
    x.strokeStyle = EDGE; x.lineWidth = 2; for (const r of [44, 88, R0]){ x.beginPath(); x.arc(cx, cy, r, 0, 7); x.stroke(); }
    x.fillStyle = INK; x.beginPath(); x.arc(cx, cy, 9, 0, 7); x.fill();
    const m = mins(RAIN_AT - d);
    text(x, m ? `Rain starting in ${m} min` : 'Raining at your location', 28, 28, 404); },
  // 5. next hour: the bars scroll as the minutes pass
  (x, d, ph)=>{ card(x, 4, 0, 0, BW, BH); head(x, 'Next-hour precipitation', 28, 52, true);
    const toRain = mins(RAIN_AT - d), toDry = mins(DRY_AT - d);
    text(x, toRain ? 'Rain starting' : toDry ? 'Light rain stopping' : 'No rain', 34, 28, 104);
    text(x, toRain ? `in ${toRain} min` : toDry ? `in ${toDry} min` : 'for the next hour', 34, 28, 144);
    for (let i = 0; i < 12; i++){
      const t = (d - RAIN_AT)/60e3 + i*5, v = t < 0 || t > 40 ? 0 : Math.sin(Math.PI*t/40)*(.75 + .25*Math.sin(t*.7)), h = Math.max(4, v*150), X = 32 + i*26.5;
      x.fillStyle = v ? SKY : BAR; x.beginPath(); x.roundRect(X, 352 - h, 18, h, 4); x.fill(); }
    x.fillStyle = INK; x.globalAlpha = .5 + .5*Math.sin(ph*Math.PI*2); x.fillRect(30, 200, 3, 156); x.globalAlpha = 1;
    ['Now', '20m', '40m', '60m'].forEach((s, i)=>text(x, s, 22, 32 + i*99, 392, { col: DIM, align: i ? 'center' : 'left' })); },
  // 6. wind and humidity
  (x, d, ph, ms)=>{ card(x, 5, 0, 0, BW, 208); card(x, 5, 0, 232, BW, 208);
    const gust = 19 + Math.round(4*Math.sin(ms/1700) + 2*Math.sin(ms/530));
    head(x, 'Wind', 28, 50, true); text(x, String(gust), 92, 28, 142); text(x, 'km/h', 30, 136, 142, { col: DIM });
    text(x, 'Gusts 32 km/h, SW', 26, 28, 186, { col: DIM });
    x.save(); x.translate(296, 116); x.strokeStyle = EDGE; x.lineWidth = 4; x.beginPath(); x.arc(0, 0, 48, 0, 7); x.stroke();
    x.rotate(Math.PI*.75 + .12*Math.sin(ms/900)); x.fillStyle = INK; x.beginPath(); x.moveTo(0, -44); x.lineTo(12, 10); x.lineTo(0, 2); x.lineTo(-12, 10); x.fill();
    x.restore(); text(x, 'N', 20, 296, 60, { col: DIM, align: 'center' });
    head(x, 'Humidity', 28, 282, true); text(x, '86%', 92, 28, 374);
    text(x, `The dew point is ${deg(11)} now`, 26, 28, 418, { col: DIM }); },
  // 7. feels like and UV
  (x)=>{ card(x, 6, 0, 0, BW, 208); card(x, 6, 0, 232, BW, 208);
    head(x, 'Feels like', 28, 50, true); text(x, deg(12), 92, 28, 142);
    text(x, 'Wind makes it feel cooler.', 24, 28, 186, { col: DIM });
    head(x, 'UV index', 28, 282, true); text(x, '1', 92, 28, 374); text(x, 'Low', 40, 92, 374);
    const g = x.createLinearGradient(28, 0, BW - 28, 0); g.addColorStop(0, '#7fc29b'); g.addColorStop(.4, SUN); g.addColorStop(.75, '#e08a4a'); g.addColorStop(1, '#b0507a');
    x.fillStyle = g; x.beginPath(); x.roundRect(28, 398, BW - 56, 10, 5); x.fill(); x.fillStyle = INK; x.beginPath(); x.arc(46, 403, 11, 0, 7); x.fill(); },
  // 8. the sun: where it is on today's arc, and how long until it sets or rises
  (x, d)=>{ card(x, 7, 0, 0, BW, 208); card(x, 7, 0, 232, BW, 208);
    const m = d.getHours()*60 + d.getMinutes(), rise = 7*60 + 52, set = 15*60 + 54, up = m >= rise && m < set;
    const left = up ? set - m : (rise - m + 1440) % 1440;
    head(x, up ? 'Sunset' : 'Sunrise', 28, 50, true); text(x, up ? '15:54' : '07:52', 76, 28, 132);
    text(x, `in ${Math.floor(left/60)}h ${two(left % 60)}m`, 24, BW - 28, 60, { col: DIM, align: 'right' });
    const P = (k)=>{ const u = 1 - k; return [u*u*u*28 + 3*u*u*k*120 + 3*u*k*k*250 + k*k*k*(BW - 28), u*u*u*186 + 3*u*u*k*126 + 3*u*k*k*126 + k*k*k*186]; };
    x.strokeStyle = SKY; x.lineWidth = 4; x.beginPath(); x.moveTo(28, 186); x.bezierCurveTo(120, 126, 250, 126, BW - 28, 186); x.stroke();
    x.fillStyle = EDGE; x.fillRect(28, 172, BW - 56, 2);
    const k = up ? (m - rise)/(set - rise) : 0, [sx, sy] = P(k); x.fillStyle = up ? SUN : DIM; x.beginPath(); x.arc(sx, up ? sy : 186, 13, 0, 7); x.fill();
    head(x, 'Pressure', 28, 282, true); text(x, '1008', 80, 28, 368); text(x, 'hPa', 30, 210, 368, { col: DIM });
    text(x, 'Falling. More rain tonight.', 24, 28, 414, { col: DIM }); },
];

function paintPrint(){
  const x = PBig.getContext('2d'), d = new Date(), ms = performance.now(), ph = (ms/1000) % 1;
  // the screen's ground: a night-sky gradient from the centre out
  const g = x.createRadialGradient(S/2, S/2, 0, S/2, S/2, S*.5); g.addColorStop(0, '#24375a'); g.addColorStop(.55, NAVY); g.addColorStop(1, DEEP);
  x.fillStyle = g; x.fillRect(0, 0, S, S);
  for (let i = 0; i < GORES; i++){
    // gore i lies between ribs at angles i*WEDGE and (i+1)*WEDGE in the canopy's x/z plane; its centre line
    // points along `a`. The canvas y axis runs against z (the texture is flipped), so rotate to match.
    const a = (i + .5)*WEDGE;
    x.save(); x.translate(S/2, S/2); x.rotate(-a - Math.PI/2);
    // local frame: +y runs from the canopy's centre out to the rim; the card sits in the wide outer part
    x.translate(-BW/2, TIP*.46);
    PANELS[i](x, d, ph, ms);
    x.restore();
  }
  // round the top notch: the app's status bar, time and battery, then page dots, one per card
  for (let i = 0; i < GORES; i++){ const a = (i + .5)*WEDGE; x.save(); x.translate(S/2, S/2); x.rotate(-a - Math.PI/2); x.translate(0, TIP*.3);
    if (i === 0){ text(x, hm(d), 30, -70, 10, { align: 'center', w: 'bold' });
      x.strokeStyle = INK; x.lineWidth = 3; x.strokeRect(36, -8, 54, 24); x.fillStyle = INK; x.fillRect(40, -4, 38, 16); x.fillRect(91, 0, 5, 8); }
    else { x.fillStyle = i === 1 ? INK : 'rgba(255,255,255,.35)'; x.beginPath(); x.arc(0, 0, 8, 0, 7); x.fill(); }
    x.restore(); }
  const s = PSmall.getContext('2d'); s.imageSmoothingQuality = 'high'; s.drawImage(PBig, 0, 0, PSmall.width, PSmall.height);
  printMap.needsUpdate = true;
}
paintPrint();
new FontFace('RTR Myriad', 'url(/fonts/MyriadPro-Regular.otf)').load()
  .then(f=>{ document.fonts.add(f); paintPrint(); }).catch(()=>{})
  .finally(()=>document.getElementById('umbrella-load')?.remove());

// a tap on the screen, at a point of the print: find the gore's card, press it and switch the units
function tapPrint(uv){
  const dx = uv.x - .5, dz = uv.y - .5, r = Math.hypot(dx, dz)*S;
  if (r < TIP*.4) return;
  app.tap = Math.floor(((Math.atan2(dz, dx) + 2*Math.PI) % (2*Math.PI))/WEDGE) % GORES; app.tapAt = performance.now();
  app.unit = app.unit === 'C' ? 'F' : 'C'; paintPrint();
}
// ---------- materials ----------
// matte and unlit: the light and shade are painted on in pixels (see lowpoly.js); the canopy's
// pixels follow the forecast print's grid
// (outside, a coarser grid of a third of the print's resolution, so the shading pixels read from a distance)
const CANVAS = pixelMat(T, { color: 0xeeeeec, tex: [PSmall.width/3, PSmall.height/3], lo: .4, hi: .96, mid: 30, grad: .025, side: T.FrontSide, name: 'CanopyTop' });
// the forecast app is a screen: it gives its own light, so it is unlit and never shaded, in either look
const PRINT = new T.MeshBasicMaterial({ map: printMap, side: T.BackSide, name: 'CanopyScreen' });
const METAL = matte(T, 0xb9bcc0, { cell: .12, mid: 22, grad: .012 }, { name: 'Shaft' });
const RIB = matte(T, 0x4a4d52, .12, { name: 'Rib' });
const PLASTIC = matte(T, 0xf2f2f0, { cell: .12, lo: .4, hi: .96 }, { name: 'WhitePlastic' });

// ---------- scene ----------
const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.outputEncoding = T.sRGBEncoding; renderer.setClearColor(new T.Color(0xffffff), 0);
view.prepend(renderer.domElement);
const scene = new T.Scene();
const cam = new T.PerspectiveCamera(30, 1, .5, 800);
const model = new T.Group(); model.name = 'Umbrella'; scene.add(model);
const mesh = (geo, mat, name)=>{ const m = new T.Mesh(geo, mat); if (name) m.name = name; return m; };

// ---------- the frame: shaft, top notch and tip, J handle ----------
const NOTCH = 34.6, R = 24, SHAFT0 = 7.6;               // rib hinge height, rib length, where the shaft meets the handle
const shaft = mesh(new T.CylinderGeometry(.24, .24, NOTCH - SHAFT0, 5), METAL, 'Shaft'); shaft.position.y = (NOTCH + SHAFT0)/2; model.add(shaft);
const notch = mesh(new T.CylinderGeometry(.62, .7, .9, 6), PLASTIC, 'TopNotch'); notch.position.y = NOTCH + .1; model.add(notch);
const cap = mesh(new T.CylinderGeometry(.5, .62, .5, 6), PLASTIC, 'TopCap'); cap.position.y = NOTCH + .8; model.add(cap);
const tip = mesh(new T.CylinderGeometry(.16, .24, 1.6, 4), PLASTIC, 'Ferrule'); tip.position.y = NOTCH + 1.85; model.add(tip);
const collar = mesh(new T.CylinderGeometry(.42, .5, .8, 6), METAL, 'Collar'); collar.position.y = SHAFT0 + .1; model.add(collar);
{ // the J: straight grip down from the shaft, then the hook curling up to the right
  const p = [[0, SHAFT0], [0, 5.2], [0, 3.2], [.35, 1.6], [1.5, .55], [2.9, .55], [3.9, 1.5], [4.15, 2.8], [4.0, 3.6]];
  const curve = new T.CatmullRomCurve3(p.map(([x, y])=>new T.Vector3(x, y, 0)));
  model.add(mesh(new T.TubeGeometry(curve, 9, .58, 5, false), PLASTIC, 'Handle'));
  const end = mesh(new T.SphereGeometry(.58, 5, 3), PLASTIC, 'HandleEnd'); end.position.set(4.0, 3.6, 0); model.add(end);
}
const runner = mesh(new T.CylinderGeometry(.48, .48, 2.2, 6), METAL, 'Runner'); model.add(runner);
const spring = mesh(new T.BoxGeometry(.16, .9, .4), METAL, 'Catch'); model.add(spring);

// ---------- the canopy: eight gores between the ribs, morphed by the open amount t ----------
const NU = 40, NV = 12;   // a smooth canopy                                   // facets along a rib and across a gore
const STRETCH_AT = 8.6;                                 // where the stretcher meets the rib
const rad = Math.PI/180;
// angle of the rib from the downward shaft axis at fraction k along it: near flat at the notch, curving down to the tip
const ribAngle = (k, t)=>T.MathUtils.lerp(3*rad, (82 - 46*k*k)*rad, t);
// sample one rib at the open amount t: points along it in (r, y), r measured out from the shaft
function ribProfile(t){
  const pts = [[0, NOTCH]], steps = 28; let r = 0, y = NOTCH;
  for (let i = 0; i < steps; i++){ const k = (i + .5)/steps, a = ribAngle(k, t), ds = R/steps; r += Math.sin(a)*ds; y -= Math.cos(a)*ds; pts.push([r, y]); }
  return (s)=>{ const f = Math.min(steps, Math.max(0, s/R*steps)), i = Math.floor(f), j = Math.min(steps, i + 1), u = f - i;
    return [pts[i][0] + (pts[j][0] - pts[i][0])*u, pts[i][1] + (pts[j][1] - pts[i][1])*u]; };
}
const canopyGeo = new T.BufferGeometry();
const VPG = (NU + 1)*(NV + 1), cpos = new Float32Array(GORES*VPG*3), cuv = new Float32Array(GORES*VPG*2), cidx = [];
for (let g = 0; g < GORES; g++){
  const a0 = g*WEDGE, a1 = a0 + WEDGE;
  for (let i = 0; i <= NU; i++) for (let j = 0; j <= NV; j++){
    // the print is mapped by distance along the rib, so the panels keep their proportions on the dome
    const k = i/NU, v = j/NV, n = g*VPG + i*(NV + 1) + j;
    const ux = (1 - v)*Math.cos(a0) + v*Math.cos(a1), uz = (1 - v)*Math.sin(a0) + v*Math.sin(a1);
    cuv[n*2] = .5 + ux*k*TIP/S; cuv[n*2 + 1] = .5 + uz*k*TIP/S;
  }
  for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++){
    const a = g*VPG + i*(NV + 1) + j, b = a + 1, c = a + NV + 1, d = c + 1;
    cidx.push(a, b, c, b, d, c);                         // wound so the faces point out, away from the shaft
  }
}
canopyGeo.setAttribute('position', new T.BufferAttribute(cpos, 3));
canopyGeo.setAttribute('uv', new T.BufferAttribute(cuv, 2));
canopyGeo.setIndex(cidx);
const top = mesh(canopyGeo, CANVAS, 'CanopyTop'), under = mesh(canopyGeo, PRINT, 'CanopyPrint');
model.add(top, under);

// ribs, stretchers and tips: unit cylinders laid between two points each frame
const UNIT = new T.CylinderGeometry(1, 1, 1, 3); UNIT.translate(0, .5, 0);
const UP = new T.Vector3(0, 1, 0), tmp = new T.Vector3();
function bar(m, p, q, r){ tmp.subVectors(q, p); const len = tmp.length(); m.position.copy(p); m.scale.set(r, len || 1e-4, r); m.quaternion.setFromUnitVectors(UP, tmp.normalize()); }
const ribs = [], stretchers = [], tips = [];
for (let g = 0; g < GORES; g++){
  const segs = []; for (let i = 0; i < 6; i++){ const m = mesh(UNIT, RIB, 'Rib'); model.add(m); segs.push(m); } ribs.push(segs);
  const st = mesh(UNIT, RIB, 'Stretcher'); model.add(st); stretchers.push(st);
  const tp = mesh(new T.CylinderGeometry(.16, .24, .9, 4), PLASTIC, 'RibTip'); tp.geometry.translate(0, .45, 0); model.add(tp); tips.push(tp);
}

// open: the stretcher length is fixed by the open pose, and the runner slides to keep it
const openRib = ribProfile(1), [sr, sy] = openRib(STRETCH_AT), RUNNER_OPEN = 25.2, STRETCH_LEN = Math.hypot(sr, sy - RUNNER_OPEN);
const P = new T.Vector3(), Q = new T.Vector3();
function build(t){
  const rib = ribProfile(t);
  for (let g = 0; g < GORES; g++){
    const a0 = g*WEDGE, a1 = a0 + WEDGE, mid = a0 + WEDGE/2;
    for (let i = 0; i <= NU; i++){
      const k = i/NU, [r, y] = rib(k*R);
      for (let j = 0; j <= NV; j++){
        const v = j/NV, n = (g*VPG + i*(NV + 1) + j)*3, bow = Math.sin(Math.PI*v);
        // the fabric runs straight from rib to rib; at the hem it lifts a little between the ribs (the scallop),
        // and folded it pleats outward between the ribs
        let x = r*((1 - v)*Math.cos(a0) + v*Math.cos(a1)), z = r*((1 - v)*Math.sin(a0) + v*Math.sin(a1)), yy = y;
        yy += t*bow*k**4*1.1;
        const fold = (1 - t)*bow*Math.min(1, k*3)*1.25;
        x += Math.cos(mid)*fold; z += Math.sin(mid)*fold;
        cpos[n] = x; cpos[n + 1] = yy; cpos[n + 2] = z;
      }
    }
    // the rib itself, tucked just under the fabric
    const ca = Math.cos(a0), sa = Math.sin(a0), drop = .14;
    for (let i = 0; i < 6; i++){
      const [r0, y0] = rib(i/6*R), [r1, y1] = rib((i + 1)/6*R);
      P.set(ca*(r0 - drop), y0 - drop, sa*(r0 - drop)); Q.set(ca*(r1 - drop), y1 - drop, sa*(r1 - drop));
      bar(ribs[g][i], P, Q, .07);
    }
    const [er, ey] = rib(R), [br, by] = rib(R - .9);
    P.set(ca*br, by, sa*br); Q.set(ca*er, ey, sa*er); bar(tips[g], P, Q, 1); tips[g].scale.set(1, 1, 1);
    const [ar, ay] = rib(STRETCH_AT);
    const ry = ay - Math.sqrt(Math.max(0, STRETCH_LEN**2 - ar**2));
    P.set(ca*.45, ry + .6, sa*.45); Q.set(ca*(ar - drop), ay - drop, sa*(ar - drop)); bar(stretchers[g], P, Q, .06);
    if (g === 0){ runner.position.y = ry; spring.position.set(.28, t > .9 ? ry - 1.9 : 16.2, 0); }
  }
  canopyGeo.attributes.position.needsUpdate = true;
  canopyGeo.computeVertexNormals();                      // smooth across a gore, creased at the ribs: shades in pixel bands
  canopyGeo.computeBoundingSphere();
}

// ---------- camera views + controls ----------
const ctr = new T.OrbitControls(cam, renderer.domElement);
ctr.enableDamping = true; ctr.minDistance = 16; ctr.maxDistance = 260; ctr.autoRotateSpeed = 1.4;
const V = {
  hero:  [[-50, 2, 62], [0, 22, 0]],
  under: [[-6, -38, 8], [0, 24, 0]],
  top:   [[-46, 92, 58], [0, 22, 0]],
  side:  [[0, 22, 104], [0, 20, 0]],
  handle:[[-16, 6, 22], [1.5, 4.5, 0]],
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
const sb = document.getElementById('umbrella-spin'); sb?.setAttribute('aria-pressed', spin); ctr.autoRotate = spin;

// ---------- open / close: eased toward the target ----------
let openGoal = 1, openT = 1, lastPaint = 0;
const OS = { x: 1, v: 0 };   // the canopy's spring
function loop(now){
  if (ROOT.hidden){ requestAnimationFrame(loop); return; }
  if (tween){ const k = Math.min(1, (now - tween.s)/700), e = ease(k);
    cam.position.lerpVectors(tween.p0, tween.p, e); ctr.target.lerpVectors(tween.t0, tween.t, e); if (k === 1) tween = null; }
  // the app runs while the canopy is open: repaint the screen a few times a second
  if (openT > .3 && now - lastPaint > 120){ lastPaint = now; paintPrint(); }
  // the canopy has weight: it pops open past taut and bounces back, and closing it settles with a small sway
  const dt = Math.min(.05, (now - (loop.t || now))/1000); loop.t = now;
  if (Math.abs(OS.x - openGoal) > 1e-3 || Math.abs(OS.v) > 1e-3){ openT = springStep(OS, openGoal, dt, openGoal ? 70 : 40, openGoal ? 11 : 9); build(Math.max(0, Math.min(1.05, openT))); }
  ctr.update(); renderer.render(scene, cam); requestAnimationFrame(loop);
}
size(); build(1); requestAnimationFrame(loop);

// ---------- buttons, and clicks on the canopy ----------
const press = (el, on)=>el.setAttribute('aria-pressed', on);
const openBtn = document.getElementById('umbrella-open');
const setOpen = (on)=>{ if (on && !openGoal) paintPrint(); openGoal = on ? 1 : 0; press(openBtn, on); };
openBtn.addEventListener('click', ()=>setOpen(!openGoal));
// like the default view, the umbrella is open again whenever the shop or its page is opened
// (after every tab change, see RESET_EVENT in useThree), with no easing
window.addEventListener('rtr-reset', ()=>{ setOpen(true); openT = 1; OS.x = 1; OS.v = 0; build(1); if (tween) tween.s = -1e9; });
ROOT.querySelectorAll('[data-v]').forEach(b=>b.addEventListener('click', ()=>{
  ROOT.querySelectorAll('[data-v]').forEach(x=>press(x, x === b)); go(b.dataset.v); }));
sb?.addEventListener('click', ()=>{ spin = !spin; ctr.autoRotate = spin; press(sb, spin); });

const ray = new T.Raycaster(), ptr = new T.Vector2(); let downAt = null;
renderer.domElement.addEventListener('pointerdown', e=>{ downAt = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', e=>{
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5) return;
  const r = renderer.domElement.getBoundingClientRect(); ptr.set(((e.clientX - r.left)/r.width)*2 - 1, -((e.clientY - r.top)/r.height)*2 + 1);
  ray.setFromCamera(ptr, cam);
  // a tap on the screen underneath works the app; a click on the white top or the runner opens or closes it
  const hit = ray.intersectObjects([top, under, runner], false)[0];
  if (!hit) return;
  if (hit.object === under && openT > .9) tapPrint(hit.uv); else setOpen(!openGoal);
});

// hooks for offline export
window.__umbrella = { scene, model, cam, ctr, renderer, go, V, setOpen, paintPrint, PBig };
}
