// Accept Cookie Jar (RTR-KIT-01): a round glass penny-candy jar full of chocolate chip cookies. Its lid is
// the cookie consent pop-up itself: a white rounded rectangle printed "Choose your cookies", with
// "Accept all" as the dark default button and "Reject non-essential cookies" as the pale one.
// Accept all lifts the lid up on its hinge. Reject non-essential cookies takes every cookie
// away but the few essential ones at the bottom, and leaves the lid down.
// Units are inches; the ground is y = 0; the front of the jar faces +z.
import { matte, pixelMat } from './lowpoly';
import { mergeBufferGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export function initCookieJar(T) {
const ROOT = document.getElementById('p-cookiejar');
const view = document.getElementById('cookiejar-view');

// seeded random, so the jar is filled the same way on every visit
let seed = 20261215;
const rnd = ()=>{ seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0)/4294967296; };
const lerp = (a, b, k)=>a + (b - a)*k;
const ease = (k)=>k < .5 ? 2*k*k : 1 - ((-2*k + 2)**2)/2;
const canvas = (w, h)=>{ const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const smoothTex = (t)=>{ t.encoding = T.sRGBEncoding; t.anisotropy = 8; return t; };

// ---------- the banner on the lid ----------
const FONT = '"RTR Myriad", "Myriad Pro", Helvetica, Arial, sans-serif';
const BW = 1600, BH = 1100;                       // canvas px, for the 4.4 x 3.02 in lid
const BTN = { accept: [110, 585, 1380, 170], reject: [110, 795, 1380, 170] };
const BCan = canvas(BW, BH), bannerMap = smoothTex(new T.CanvasTexture(BCan));
let choice = null, flash = null;                  // null (not chosen yet), 'all' or 'essential'
function pill(x, [X, Y, W, H], fill, stroke){ x.beginPath(); x.roundRect(X, Y, W, H, H/2); x.fillStyle = fill; x.fill(); if (stroke){ x.lineWidth = 6; x.strokeStyle = stroke; x.stroke(); } }
function paintBanner(){
  const x = BCan.getContext('2d');
  x.clearRect(0, 0, BW, BH);
  x.fillStyle = '#fbfbfb'; x.beginPath(); x.roundRect(0, 0, BW, BH, 70); x.fill();
  x.textBaseline = 'alphabetic'; x.textAlign = 'left';
  x.fillStyle = '#1c1e21'; x.font = `bold 124px ${FONT}`; x.fillText('Choose your cookies', 110, 230);
  x.fillStyle = '#2b2d31'; x.font = `62px ${FONT}`;
  x.fillText('This jar uses cookies to sweeten your visit, remember', 110, 340);
  x.fillText('your cravings, and keep the snacks coming.', 110, 414);
  x.fillText('See ingredients and manage', 110, 494);
  const lw = x.measureText('See ingredients and manage').width; x.fillRect(110, 504, lw, 4);
  // the buttons; the one just pressed (or chosen) shows it
  const on = (k)=>flash === k || (choice === 'all' && k === 'accept') || (choice === 'essential' && k === 'reject');
  pill(x, BTN.accept, on('accept') ? '#3a3d42' : '#1c1e21');
  pill(x, BTN.reject, on('reject') ? '#d3d6f6' : '#ecedfc', '#1c1e21');
  x.textAlign = 'center'; x.font = `bold 66px ${FONT}`;
  x.fillStyle = '#ffffff'; x.fillText('Accept all', BW/2, BTN.accept[1] + 106);
  x.fillStyle = '#1c1e21'; x.fillText('Reject non-essential cookies', BW/2, BTN.reject[1] + 106);
  bannerMap.needsUpdate = true;
}
paintBanner();
new FontFace('RTR Myriad', 'url(/fonts/MyriadPro-Regular.otf)').load().then(f=>{ document.fonts.add(f); paintBanner(); }).catch(()=>{})
  .finally(()=>document.getElementById('cookiejar-load')?.remove());

// ---------- the cookie print: golden dough, darker baked edge, cracks, crumbs and chips ----------
const CCan = canvas(512, 512), cookieMap = smoothTex(new T.CanvasTexture(CCan));
{ const x = CCan.getContext('2d'), c = 256;
  const g = x.createRadialGradient(c, c, 20, c, c, 256);
  g.addColorStop(0, '#f0c47e'); g.addColorStop(.5, '#e6b26a'); g.addColorStop(.8, '#d4954c'); g.addColorStop(1, '#b8732f');
  x.fillStyle = g; x.fillRect(0, 0, 512, 512);
  // mottled bake: soft lighter and darker blotches
  for (let i = 0; i < 260; i++){ const r = 6 + rnd()*26; x.fillStyle = rnd() < .5 ? `rgba(245,215,160,${rnd()*.18})` : `rgba(150,90,40,${rnd()*.14})`;
    x.beginPath(); x.ellipse(rnd()*512, rnd()*512, r, r*(.5 + rnd()*.5), rnd()*3, 0, 7); x.fill(); }
  // cracks across the top, lighter dough showing inside
  for (let i = 0; i < 14; i++){ let px = c + (rnd() - .5)*300, py = c + (rnd() - .5)*300, a = rnd()*7;
    x.lineCap = 'round';
    for (let k = 0; k < 6; k++){ const nx = px + Math.cos(a)*(10 + rnd()*18), ny = py + Math.sin(a)*(10 + rnd()*18);
      x.strokeStyle = 'rgba(120,70,30,.5)'; x.lineWidth = 3 + rnd()*3; x.beginPath(); x.moveTo(px, py); x.lineTo(nx, ny); x.stroke();
      x.strokeStyle = 'rgba(240,205,150,.45)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(px + 1.5, py + 1.5); x.lineTo(nx + 1.5, ny + 1.5); x.stroke();
      px = nx; py = ny; a += (rnd() - .5)*1.4; } }
  // crumbs and sugar
  for (let i = 0; i < 2600; i++){ x.fillStyle = rnd() < .5 ? `rgba(255,235,190,${rnd()*.35})` : `rgba(110,60,25,${rnd()*.3})`; const d = 1 + rnd()*2.5; x.fillRect(rnd()*512, rnd()*512, d, d); }
  // flat chips melted into the dough
  for (let i = 0; i < 22; i++){ const a = rnd()*7, r = Math.sqrt(rnd())*215, cx = c + Math.cos(a)*r, cy = c + Math.sin(a)*r, s = 7 + rnd()*12;
    x.fillStyle = '#3b2216'; x.beginPath(); for (let k = 0; k < 8; k++){ const b = k/8*7, q = s*(.7 + rnd()*.4); x.lineTo(cx + Math.cos(b)*q, cy + Math.sin(b)*q); } x.fill();
    x.fillStyle = 'rgba(255,255,255,.12)'; x.beginPath(); x.arc(cx - s*.3, cy - s*.3, s*.3, 0, 7); x.fill(); }
  cookieMap.needsUpdate = true; }

// ---------- materials (the studio layer gives each its physical twin, by name) ----------
// the glass draws itself (the studio layer leaves a plain shader alone): nearly clear where it faces you, darkening
// toward its silhouette as real glass does, with the studio's softboxes glinting off it
const glassMat = (k)=>new T.ShaderMaterial({
  transparent: true, depthWrite: false, side: T.DoubleSide, name: 'JarGlassShader',
  uniforms: { uK: { value: k } },
  vertexShader: `varying vec3 vN; varying vec3 vW;
    void main(){ vN = normalize(mat3(modelMatrix)*normal); vec4 w = modelMatrix*vec4(position, 1.); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
  fragmentShader: `uniform float uK; varying vec3 vN; varying vec3 vW;
    void main(){
      vec3 v = normalize(cameraPosition - vW), n = normalize(vN); if (!gl_FrontFacing) n = -n;
      float f = 1. - abs(dot(n, v)), edge = pow(f, 2.6);
      vec3 r = reflect(-v, n);
      // two softboxes: the key upper front left, a tall strip behind right; and a bright ceiling
      float key = smoothstep(.94, .995, dot(r, normalize(vec3(-.55, .65, .55))));
      float rim = smoothstep(.9, .985, dot(r, normalize(vec3(.75, .2, -.35))));
      float ceil = smoothstep(.7, 1., r.y)*.12;
      float spec = key*.6 + rim*.5 + ceil*f;
      vec3 col = mix(vec3(.93, .95, .96), vec3(.22, .25, .27), smoothstep(.15, .95, f));
      float a = (.035 + edge*.62)*uK;
      gl_FragColor = vec4(mix(col, vec3(1.), spec/(spec + a + 1e-3)), clamp(a + spec*.8*uK, 0., 1.));
    }`,
});
const GLASS = glassMat(1), GLASS_IN = glassMat(.55);
const LID = matte(T, 0xf4f4f2, .1, { name: 'WhitePlastic' });
const LID2 = matte(T, 0xe2e2df, .1, { name: 'WhitePlastic' });
const BANNER = pixelMat(T, { map: bannerMap, tex: [BW/8, BH/8], lo: .85, levels: 6, name: 'CookieBanner' });
const DOUGH = pixelMat(T, { map: cookieMap, vertexColors: true, cell: .06, lo: .6, name: 'Cookie' });
const CHIP = matte(T, 0x26130a, .04, { name: 'ChocolateChip' });

// ---------- scene ----------
const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.outputEncoding = T.sRGBEncoding; renderer.setClearColor(new T.Color(0xffffff), 0);
view.prepend(renderer.domElement);
const scene = new T.Scene();
const cam = new T.PerspectiveCamera(30, 1, .3, 400);
const model = new T.Group(); model.name = 'CookieJar'; scene.add(model);
const mesh = (geo, mat, name)=>{ const m = new T.Mesh(geo, mat); if (name) m.name = name; return m; };

// ---------- the jar body: a rounded, squarish glass barrel (a superellipsoid) ----------
// ---------- the jar body: a round glass drum lying on its side, after the user's side drawing ----------
// Seen from the side it is a circle with a flat bottom; its two round ends face left and right (x), with
// softly rounded edges; the mouth is a round collar on the upper front shoulder, at 45 degrees, its lid slanting toward you.
const HL = 3.7, RB = 4.1, BOT = .82;                                 // half length along x, the drum's radius, the flat bottom (share of RB below the centre)
const C = new T.Vector3(0, RB*BOT + .02, 0);                         // the drum's axis, at the centre
// the jar's implicit function of a point relative to the centre, < 1 inside, for a jar shrunk by s all round;
// it scales as the 6th power of distance from the centre, so a ray from the centre meets the surface at F(d)^(-1/6)
function F(x, y, z, s = 0){
  const r = RB - s, h = HL - s;
  // round above the axis, a rounded square below it, so the bottom sits flat
  const rho = y >= 0 ? Math.hypot(y, z) : (Math.abs(y/BOT)**4 + Math.abs(z)**4)**.25;
  return (Math.abs(x)/h)**6 + (rho/r)**6;
}
const surfaceAlong = (d, s = 0)=>d.clone().multiplyScalar(F(d.x, d.y, d.z, s)**(-1/6)).add(C);
const normalAt = (p, s = 0)=>{ const e = .005, f = (x, y, z)=>F(x - C.x, y - C.y, z - C.z, s);
  return new T.Vector3(f(p.x + e, p.y, p.z) - f(p.x - e, p.y, p.z), f(p.x, p.y + e, p.z) - f(p.x, p.y - e, p.z), f(p.x, p.y, p.z + e) - f(p.x, p.y, p.z - e)).normalize(); };

// the opening and its lid: a rounded rectangle, the same shape as the consent banner, on the upper front
// shoulder at 45 degrees as in the drawing; the lid lifts up on a hinge along its back edge
const SW = 4.4, SH = 3.02, SR = .2;                                  // the lid (and banner): width, depth, corner radius
const NW = SW - .4, NH = SH - .4, NR = .16;                          // the glass collar inside it
const AX = new T.Vector3(0, 1, 1).normalize();                       // the opening's axis
const P0 = surfaceAlong(AX);                                         // where the axis meets the body
// across the opening: u along the jar (x), v up the slope toward the back (the banner's up)
const basis = (()=>{ const u = new T.Vector3(1, 0, 0), v = AX.clone().cross(u); return [u, v]; })();
// a rounded rectangle's outline, counter-clockwise, as [x, y] pairs
function rr(w, h, r, seg = 8){ const p = [];
  for (const [cx, cy, a0] of [[w/2 - r, h/2 - r, 0], [-w/2 + r, h/2 - r, .5], [-w/2 + r, -h/2 + r, 1], [w/2 - r, -h/2 + r, 1.5]])
    for (let i = 0; i <= seg; i++){ const a = (a0 + i/seg*.5)*Math.PI; p.push([cx + r*Math.cos(a), cy + r*Math.sin(a)]); }
  return p; }
const rrShape = (w, h, r)=>{ const s = new T.Shape(), p = rr(w, h, r); s.moveTo(...p[0]); p.slice(1).forEach(q=>s.lineTo(...q)); s.closePath(); return s; };
const inRR = (x, y, w, h, r)=>{ const dx = Math.max(Math.abs(x) - (w/2 - r), 0), dy = Math.max(Math.abs(y) - (h/2 - r), 0); return Math.abs(x) <= w/2 && Math.abs(y) <= h/2 && Math.hypot(dx, dy) <= r; };
const insideAt = (p)=>F(p.x - C.x, p.y - C.y, p.z - C.z) < 1;
// for each point round the collar, how far along the axis it meets the body
function meetAt([x, y]){
  const q = P0.clone().addScaledVector(basis[0], x).addScaledVector(basis[1], y);
  let lo = -4, hi = 3;                                                  // inside at lo, outside at hi
  for (let i = 0; i < 40; i++){ const m = (lo + hi)/2; if (insideAt(q.clone().addScaledVector(AX, m))) lo = m; else hi = m; }
  return [q, (lo + hi)/2];
}
const outline = rr(NW, NH, NR, 10), NS = outline.length;
const meets = outline.map(meetAt);
const NECK_TOP = Math.max(...meets.map(m=>m[1])) + .3;               // a short collar: the lid sits almost on the shoulder

// the glass shell, cast out from the centre, with a hole where the neck rises from it
function shell(s){
  const NU = 144, NV = 96, pos = [], nor = [], idx = [];
  for (let j = 0; j <= NV; j++){
    const eta = -Math.PI/2 + j/NV*Math.PI, ce = Math.cos(eta), se = Math.sin(eta);
    for (let i = 0; i <= NU; i++){
      // the poles of the grid on the drum's round ends (x), so its circles follow the drum
      const w = i/NU*Math.PI*2, d = new T.Vector3(se, ce*Math.sin(w), ce*Math.cos(w));
      const p = surfaceAlong(d, s), n = normalAt(p, s);
      pos.push(p.x, p.y, p.z); nor.push(n.x, n.y, n.z);
    }
  }
  const P = (k)=>new T.Vector3(pos[k*3], pos[k*3 + 1], pos[k*3 + 2]);
  const inNeck = (a, b, c)=>{ const m = P(a).add(P(b)).add(P(c)).multiplyScalar(1/3).sub(P0), along = m.dot(AX);
    return along > -2 && inRR(m.dot(basis[0]), m.dot(basis[1]), NW - .06, NH - .06, NR); };
  for (let j = 0; j < NV; j++) for (let i = 0; i < NU; i++){
    const a = j*(NU + 1) + i, b = a + 1, c = a + NU + 1, d = c + 1;
    if (!inNeck(a, b, c)) idx.push(a, b, c);
    if (!inNeck(b, d, c)) idx.push(b, d, c);
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
  return g;
}
{ const body = mesh(shell(0), GLASS, 'JarBody'); body.renderOrder = 4; body.userData.noShadow = true; model.add(body);
  // the inner face of the glass, a little in: the two together read as its thickness
  const inner = mesh(shell(.16), GLASS_IN, 'JarInner'); inner.renderOrder = 3; inner.userData.noShadow = true; model.add(inner); }
{ // the neck: a glass collar from where it meets the body up to its rim
  const pos = [], idx = [], ring = 3;
  for (let i = 0; i <= NS; i++){
    const [q, t0] = meets[i % NS];
    for (let k = 0; k < ring; k++){ const t = lerp(t0 - .05, NECK_TOP, k/(ring - 1)); const p = q.clone().addScaledVector(AX, t); pos.push(p.x, p.y, p.z); }
  }
  for (let i = 0; i < NS; i++) for (let k = 0; k < ring - 1; k++){ const a = i*ring + k, b = a + 1, c = a + ring, d = c + 1; idx.push(a, c, b, b, c, d); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const neck = mesh(g, GLASS, 'JarNeck'); neck.renderOrder = 4; neck.userData.noShadow = true; model.add(neck);
}

// ---------- the lid: a white rounded slab, the banner printed on its top, hinged along its back edge ----------
const neckFrame = new T.Group(); neckFrame.name = 'NeckFrame';
neckFrame.position.copy(P0).addScaledVector(AX, NECK_TOP);
neckFrame.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), AX);
model.add(neckFrame);
// lidTip: the hinge, on the lid's back edge (local -z is up the slope); lid: the slab, hung from it
const lidTip = new T.Group(), lid = new T.Group(); lid.name = 'Lid';
lidTip.position.set(0, .2, -SH/2); lid.position.set(0, -.2, SH/2); neckFrame.add(lidTip); lidTip.add(lid);
const flat = (g)=>{ g.rotateX(-Math.PI/2); return g; };              // shape xy -> the lid's plane, shape y toward the back
{ const slab = mesh(flat(new T.ExtrudeGeometry(rrShape(SW, SH, SR), { depth: .2, bevelEnabled: true, bevelThickness: .04, bevelSize: .04, bevelSegments: 3 })), LID, 'LidSlab');
  lid.add(slab);
  // a skirt under the edge that drops over the glass collar
  const ring = rrShape(SW - .04, SH - .04, SR); ring.holes.push(new T.Path(rr(NW + .1, NH + .1, NR + .05).map(([x, y])=>new T.Vector2(x, y)).reverse()));
  const skirt = mesh(flat(new T.ExtrudeGeometry(ring, { depth: .32, bevelEnabled: false })), LID2, 'LidSkirt'); skirt.position.y = -.32; lid.add(skirt);
  // a small tab at the front edge to lift it by
  const tab = mesh(flat(new T.ExtrudeGeometry(rrShape(.9, .3, .12), { depth: .12, bevelEnabled: false })), LID2, 'LidTab'); tab.position.set(0, .02, SH/2 + .08); lid.add(tab); }
// the banner printed over the whole top, its text reading from the front
const banner = (()=>{
  const g = new T.ShapeGeometry(rrShape(SW - .02, SH - .02, SR), 8), p = g.attributes.position, uv = g.attributes.uv;
  for (let i = 0; i < p.count; i++) uv.setXY(i, p.getX(i)/SW + .5, p.getY(i)/SH + .5);
  const m = mesh(flat(g), BANNER, 'CookieBanner'); m.position.y = .2 + .045; return m; })();
lid.add(banner);

// ---------- the cookies ----------
const R = 1.05, TH = .62;                                             // radius and thickness
// a cookie's profile from the centre of its top, over the rim, to the centre of its underside: [radius share, height share, shade]
const PROFILE = [];
for (let i = 0; i <= 7; i++){ const t = i/7*.93; PROFILE.push([t, .3 + .7*(1 - t**2.4)**.6, 1]); }
PROFILE.push([.985, .2, .95], [1.01, .02, .85], [.99, -.16, .75], [.94, -.27, .7], [.7, -.3, .68], [.35, -.3, .68], [0, -.3, .68]);
const topAt = (t)=>TH*(.3 + .7*Math.max(0, 1 - t**2.4)**.6);
function cookieGeo(){
  const S = 56, pos = [], col = [], uv = [], idx = [], P = PROFILE.length;
  const wob = Array.from({ length: 5 }, ()=>[rnd()*7, .02 + rnd()*.035]);
  const bump = Array.from({ length: 9 }, ()=>[(rnd() - .5)*1.4*R, (rnd() - .5)*1.4*R, .25 + rnd()*.35, (rnd() - .3)*.22]);
  for (let s = 0; s < S; s++){
    const a = s/S*Math.PI*2, ca = Math.cos(a), sa = Math.sin(a);
    const rr = R*(1 + wob.reduce((v, [ph, k], n)=>v + Math.sin(a*(n + 2) + ph)*k, 0));
    for (const [t, h, shade] of PROFILE){
      const x = ca*t*rr, z = sa*t*rr;
      let y = h*TH;
      if (h > .25) for (const [bx, bz, br, bh] of bump){ const d = Math.hypot(x - bx, z - bz)/br; if (d < 1) y += bh*TH*(1 - d*d)**2*(1 - t); }
      if (h > .1) y += (rnd() - .5)*.025;
      pos.push(x, y, z); const c = shade*(.94 + rnd()*.06); col.push(c, c*.98, c*.95); uv.push(x/(2.1*R) + .5, z/(2.1*R) + .5);
    }
  }
  for (let s = 0; s < S; s++) for (let k = 0; k < P - 1; k++){ const a = s*P + k, b = ((s + 1) % S)*P + k; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
  // the chips standing proud of the top
  const chips = [];
  for (let i = 0, n = 4 + Math.floor(rnd()*3); i < n; i++){
    const a = rnd()*7, t = Math.sqrt(rnd())*.8, s = .08 + rnd()*.06;
    const c = new T.IcosahedronGeometry(s, 1); c.scale(1 + rnd()*.4, .55 + rnd()*.25, 1 + rnd()*.3);
    c.rotateY(rnd()*7); c.translate(Math.cos(a)*t*R, topAt(t) - s*.1, Math.sin(a)*t*R);
    chips.push(c);
  }
  return [g, mergeBufferGeometries(chips)];
}
const KINDS = 4, kinds = Array.from({ length: KINDS }, cookieGeo);

// fill the jar: cookies against the glass face out toward it, the rest lie every which way
const IN = .3;                                                        // keep clear of the glass by this much
const FLOOR = C.y - RB*BOT, FILL_TOP = C.y + RB - .75;
const RIM = Array.from({ length: 10 }, (_, i)=>new T.Vector3(Math.cos(i/10*Math.PI*2)*R*1.02, 0, Math.sin(i/10*Math.PI*2)*R*1.02))
  .concat([new T.Vector3(0, TH, 0), new T.Vector3(0, -TH*.3, 0)]);
const fits = (p, q)=>RIM.every(v=>{ const w = v.clone().applyQuaternion(q).add(p); return F(w.x - C.x, w.y - C.y, w.z - C.z, IN) < 1 && w.y < FILL_TOP + .5; });
const grad = (p)=>{ const h = .01, f = (x, y, z)=>F(x - C.x, y - C.y, z - C.z, IN);
  return new T.Vector3(f(p.x + h, p.y, p.z) - f(p.x - h, p.y, p.z), f(p.x, p.y + h, p.z) - f(p.x, p.y - h, p.z), f(p.x, p.y, p.z + h) - f(p.x, p.y, p.z - h)).normalize(); };
const UP = new T.Vector3(0, 1, 0);
const placed = [];
for (let tries = 0; tries < 9000 && placed.length < 90; tries++){
  const p = new T.Vector3(C.x + (rnd()*2 - 1)*HL, FLOOR + .3 + rnd()*(FILL_TOP - FLOOR - .3), C.z + (rnd()*2 - 1)*RB);
  const f = F(p.x - C.x, p.y - C.y, p.z - C.z, IN); if (f > .9) continue;
  let up;
  if (f > .3 && p.y > FLOOR + 1.2) up = grad(p).lerp(new T.Vector3(rnd() - .5, rnd() - .5, rnd() - .5), .35).normalize();    // against the glass
  else up = new T.Vector3(rnd() - .5, 1.4 + rnd(), rnd() - .5).normalize();                                                  // lying down
  const q = new T.Quaternion().setFromUnitVectors(UP, up).multiply(new T.Quaternion().setFromAxisAngle(UP, rnd()*7));
  if (!fits(p, q)) continue;
  // slide it out until it rests on the glass, or down onto the floor
  const dir = f > .3 ? grad(p) : new T.Vector3(0, -1, 0);
  for (let k = 0; k < 30; k++){ const n = p.clone().addScaledVector(dir, .05); if (!fits(n, q)) break; p.copy(n); }
  if (placed.some(o=>o.p.distanceTo(p) < 1.05)) continue;
  placed.push({ p, q, kind: placed.length % KINDS });
}
// the essentials: the few lying lowest, which stay when the rest are rejected
const byHeight = [...placed].sort((a, b)=>a.p.y - b.p.y);
byHeight.forEach((o, i)=>{ o.essential = i < 5; o.rank = i/byHeight.length; });
const cookieMeshes = [];
for (let k = 0; k < KINDS; k++){
  const mine = placed.filter(o=>o.kind === k);
  const dough = new T.InstancedMesh(kinds[k][0], DOUGH, mine.length); dough.name = 'Cookies';
  const chips = new T.InstancedMesh(kinds[k][1], CHIP, mine.length); chips.name = 'Chips';
  dough.frustumCulled = chips.frustumCulled = false;
  model.add(dough, chips); cookieMeshes.push({ dough, chips, mine });
}
const M4 = new T.Matrix4(), ONE = new T.Vector3(1, 1, 1), S3 = new T.Vector3();
// gone: how far the rejected cookies have gone (0 all there, 1 only the essentials left)
function placeCookies(gone){
  for (const { dough, chips, mine } of cookieMeshes){
    mine.forEach((o, i)=>{
      // the top ones go first, a moment apart, shrinking away
      const k = o.essential ? 0 : ease(Math.min(1, Math.max(0, (gone*1.6 - (1 - o.rank)*.6)/1)));
      S3.copy(ONE).multiplyScalar(Math.max(1e-4, 1 - k));
      M4.compose(o.p.clone().add(new T.Vector3(0, k*.6, 0)), o.q, S3);
      dough.setMatrixAt(i, M4); chips.setMatrixAt(i, M4);
    });
    dough.instanceMatrix.needsUpdate = chips.instanceMatrix.needsUpdate = true;
  }
}
placeCookies(0);

// ---------- camera views + controls ----------
const ctr = new T.OrbitControls(cam, renderer.domElement);
ctr.enableDamping = true; ctr.minDistance = 6; ctr.maxDistance = 90; ctr.autoRotateSpeed = 1.4;
const lidAt = neckFrame.position.clone().addScaledVector(AX, .3);
const V = {
  hero:  [[-11, 9, 16.5], [0, 4.4, .3]],
  front: [[0, 6, 21], [0, 4, 0]],
  lid:   [lidAt.clone().addScaledVector(AX, 13).toArray(), lidAt.toArray()],
  side:  [[-24, 6, 1], [0, 4.3, .4]],
};
let tween = null;
function go(k){ const [p, t] = V[k]; tween = { p0: cam.position.clone(), t0: ctr.target.clone(), p: new T.Vector3(...p), t: new T.Vector3(...t), s: performance.now() }; }
cam.position.set(...V.hero[0]); ctr.target.set(...V.hero[1]);

function size(){ const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false);
  cam.aspect = w/h; cam.fov = cam.aspect < 1.3 ? 2*Math.atan(Math.tan(12.5*Math.PI/180)*1.3/cam.aspect)*180/Math.PI : 25; cam.updateProjectionMatrix(); }
const ro = new ResizeObserver(size); ro.observe(view);
let spin = !matchMedia('(prefers-reduced-motion: reduce)').matches;
const sb = document.getElementById('cookiejar-spin'); sb?.setAttribute('aria-pressed', spin); ctr.autoRotate = spin;

// ---------- the lid and the cookies, eased toward their targets ----------
let lidGoal = 0, lidT = 0, goneGoal = 0, goneT = 0;
function pose(){
  // it pops up a little at the front, then swings up and back on its hinge, like a pop-up being dismissed
  const a = ease(Math.min(1, lidT/.25)), b = ease(Math.max(0, (lidT - .2)/.8));
  lidTip.rotation.x = -(a*.12 + b*1.75);
}
function loop(now){
  if (ROOT.hidden){ requestAnimationFrame(loop); return; }
  if (tween){ const k = Math.min(1, (now - tween.s)/700), e = ease(k);
    cam.position.lerpVectors(tween.p0, tween.p, e); ctr.target.lerpVectors(tween.t0, tween.t, e); if (k === 1) tween = null; }
  if (lidT !== lidGoal){ lidT = lidGoal > lidT ? Math.min(lidGoal, lidT + 1/60) : Math.max(lidGoal, lidT - 1/60); pose(); }
  if (goneT !== goneGoal){ goneT = goneGoal > goneT ? Math.min(goneGoal, goneT + 1/70) : Math.max(goneGoal, goneT - 1/70); placeCookies(goneT); }
  ctr.update(); renderer.render(scene, cam); requestAnimationFrame(loop);
}
size(); pose(); requestAnimationFrame(loop);

// ---------- consent: the buttons below, and the ones on the banner ----------
const press = (el, on)=>el.setAttribute('aria-pressed', on);
const acceptBtn = document.getElementById('cookiejar-accept'), rejectBtn = document.getElementById('cookiejar-reject');
function choose(c){
  choice = c;
  lidGoal = c === 'all' ? 1 : 0;              // accepted: the lid comes off
  goneGoal = c === 'essential' ? 1 : 0;       // rejected: only the essential cookies stay
  press(acceptBtn, c === 'all'); press(rejectBtn, c === 'essential'); paintBanner();
}
// pressing the chosen one again takes the choice back
acceptBtn.addEventListener('click', ()=>choose(choice === 'all' ? null : 'all'));
rejectBtn.addEventListener('click', ()=>choose(choice === 'essential' ? null : 'essential'));
ROOT.querySelectorAll('[data-v]').forEach(b=>b.addEventListener('click', ()=>{
  ROOT.querySelectorAll('[data-v]').forEach(x=>press(x, x === b)); go(b.dataset.v); }));
sb?.addEventListener('click', ()=>{ spin = !spin; ctr.autoRotate = spin; press(sb, spin); });

const ray = new T.Raycaster(), ptr = new T.Vector2(); let downAt = null;
renderer.domElement.addEventListener('pointerdown', e=>{ downAt = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', e=>{
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5) return;
  const r = renderer.domElement.getBoundingClientRect(); ptr.set(((e.clientX - r.left)/r.width)*2 - 1, -((e.clientY - r.top)/r.height)*2 + 1);
  ray.setFromCamera(ptr, cam);
  const hit = ray.intersectObject(lid, true)[0];
  if (!hit) return;
  // a button on the banner: it flashes, then does what it says; anywhere else on the lid puts it back on
  if (hit.object === banner && hit.uv){
    const px = hit.uv.x*BW, py = (1 - hit.uv.y)*BH;
    const on = Object.entries(BTN).find(([, [X, Y, W, H]])=>px >= X && px <= X + W && py >= Y && py <= Y + H);
    if (on){ flash = on[0]; paintBanner(); setTimeout(()=>{ flash = null; paintBanner(); }, 180); choose(on[0] === 'accept' ? 'all' : 'essential'); return; }
  }
  if (choice) choose(null);
});

// back to the default state after every tab change (see RESET_EVENT in useThree), with no easing
window.addEventListener('rtr-reset', ()=>{
  choose(null); lidT = goneT = 0; pose(); placeCookies(0);
  if (tween) tween.s = -1e9;
});

// hooks for offline export
window.__cookiejar = { scene, model, cam, ctr, renderer, go, V, choose };
}
