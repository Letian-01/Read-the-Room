// switch scene, ported unchanged from the original artifact's inline script.
// Runs once in the browser after the product markup is mounted.
import { asReal, realize, spring, creased } from './real';
import { hiAtlas, text, loadFont } from './hiatlas';

export function initSwitch(T) {

// T is three.js plus OrbitControls, passed in by the component
const ROOT = document.getElementById('p-switch');
const SD = {"rects": {"plate_front": [0, 0, 150, 252], "recess": [151, 0, 32, 64], "lever_on": [184, 0, 32, 64], "lever_off": [151, 98, 32, 64], "plate_side": [151, 65, 32, 32], "plate_back": [184, 65, 32, 32], "screw": [217, 65, 32, 32], "lever_side": [217, 0, 32, 16], "rim": [217, 17, 16, 16]}, "glow": [5.0, 1.3, -2.43], "cover": [5.028888888888888, 1.2744444444444443, 2.4283333333333332]}, R = SD.rects, AW = 256, AH = 256;

// ---------- one texture sheet ----------
// studio-real style: the sheet redrawn sharp at 8x; the words are set in Myriad either side of the screws
// (the screws sit on the plate's centre line, 55.4 and 196.6 sheet px down)
const SC = 8, WORD_Y = [55.4, 196.6], WORD_SIZE = 21;
function words(x, a, b, cx, cy, s, col){
  text(x, a, cx - 7*s, cy, WORD_SIZE*s, { col, align: 'right' }); text(x, b, cx + 7*s, cy, WORD_SIZE*s, { col, align: 'left' }); }
const spaint = {
  plate_front: (x, r)=>{ const s = r.s;
    words(x, 'Light', 'Mode', r.x + 75*s, r.y + WORD_Y[0]*s, s, '#262626');
    words(x, 'Dark', 'Mode', r.x + 75*s, r.y + WORD_Y[1]*s, s, '#dcdcda'); },
  lever_on: (x, r)=>text(x, 'ON', r.x + 16*r.s, r.y + 15*r.s, 7*r.s, { col: '#9a9a98', track: r.s*.3 }),
  lever_off: (x, r)=>text(x, 'OFF', r.x + 16*r.s, r.y + 15*r.s, 7*r.s, { col: '#9a9a98', track: r.s*.3 }),
  screw: (x, r)=>{ const s = r.s, cx = r.x + 16*s, cy = r.y + 16*s;
    const g = x.createRadialGradient(cx - 5*s, cy - 5*s, 1, cx, cy, 15*s); g.addColorStop(0, '#f4f4f2'); g.addColorStop(1, '#b9b9b6');
    x.fillStyle = g; x.fillRect(r.x, r.y, r.w, r.h);
    x.fillStyle = '#3a3a3a'; x.fillRect(cx - 1.6*s, r.y + 3*s, 3.2*s, r.h - 6*s); },
  recess: (x, r)=>{ const g = x.createLinearGradient(0, r.y, 0, r.y + r.h); g.addColorStop(0, 'rgba(0,0,0,.35)'); g.addColorStop(.5, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.35)'); x.fillStyle = g; x.fillRect(r.x, r.y, r.w, r.h); },
};
const atlas = hiAtlas(T, { src: '/textures/switch-atlas.png', w: AW, h: AH, scale: SC, rects: R, paint: spaint });
function uvr(n){ let fu = false, fv = false;            // '~' mirrors u, '^' flips v
  while ('~^'.includes(n[0])){ if (n[0]==='~') fu = true; else fv = true; n = n.slice(1); }
  const [x,y,w,h] = R[n]; let r = [(x+.5)/AW, 1-(y+h-.5)/AH, (x+w-.5)/AW, 1-(y+.5)/AH];
  if (fu) r = [r[2], r[1], r[0], r[3]]; if (fv) r = [r[0], r[3], r[2], r[1]]; return r; }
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
const SOLID = new T.MeshLambertMaterial({map:atlas, name:'Atlas'});
// realistic style: a glossy moulded plastic plate and lever, with metal screws
const part = (geo, rects)=> new T.Mesh(uv(geo, rects), asReal(T, SOLID, [].concat(rects).includes('screw') ? 'metal' : 'plastic'));

// ---------- scene ----------
const view = document.getElementById('switch-view');
const renderer = new T.WebGLRenderer({antialias:true, alpha:true, preserveDrawingBuffer:true});
renderer.outputEncoding = T.sRGBEncoding; renderer.setClearColor(0x000000, 0);
view.prepend(renderer.domElement);
const scene = new T.Scene();
const cam = new T.PerspectiveCamera(30, 1, .1, 200);
const hemi = new T.HemisphereLight(0xffffff, 0xbdb9c9, .78); scene.add(hemi);
const sun = new T.DirectionalLight(0xfff4e0, .42); sun.position.set(-6, 9, 12); scene.add(sun);
const rim = new T.DirectionalLight(0xdfe8ff, .2); rim.position.set(8, 4, -10); scene.add(rim);
const model = new T.Group(); model.name = 'ModeSwitch'; scene.add(model);

// ---------- wall plate: rounded rectangle with a chamfered edge and the toggle opening ----------
const PW = 5.18, PH = 8.68, CR = .22, OW = .8, OH = 1.9;
const sh = new T.Shape();
sh.moveTo(-PW/2+CR, -PH/2); sh.lineTo(PW/2-CR, -PH/2); sh.quadraticCurveTo(PW/2, -PH/2, PW/2, -PH/2+CR);
sh.lineTo(PW/2, PH/2-CR); sh.quadraticCurveTo(PW/2, PH/2, PW/2-CR, PH/2); sh.lineTo(-PW/2+CR, PH/2);
sh.quadraticCurveTo(-PW/2, PH/2, -PW/2, PH/2-CR); sh.lineTo(-PW/2, -PH/2+CR); sh.quadraticCurveTo(-PW/2, -PH/2, -PW/2+CR, -PH/2);
const hole = new T.Path(); hole.moveTo(-OW/2,-OH/2); hole.lineTo(-OW/2,OH/2); hole.lineTo(OW/2,OH/2); hole.lineTo(OW/2,-OH/2); hole.lineTo(-OW/2,-OH/2);
sh.holes.push(hole);
const DEP = .1, BT = .16, BS = .16;
const plateGeo = new T.ExtrudeGeometry(sh, {depth:DEP, bevelEnabled:true, bevelThickness:BT, bevelSize:BS, bevelSegments:1, curveSegments:2});
{ // caps: front face gets the printed texture, back face plain; uvs normalised to the plate outline
  const p = plateGeo.attributes.position, u = plateGeo.attributes.uv;
  for (const g of plateGeo.groups){ for (let i=g.start;i<g.start+g.count;i++){
    const v = i; const x = p.getX(v), y = p.getY(v), z = p.getZ(v);
    if (g.materialIndex === 0) u.setXY(v, (x+PW/2)/PW, (y+PH/2)/PH);
    else u.setXY(v, .5 + x*.01, .5 + z*.01);
  }}
  // split the cap group into front (z high) and back faces
  const front = [], rest = [];
  const caps = plateGeo.groups.find(g=>g.materialIndex===0), sides = plateGeo.groups.find(g=>g.materialIndex===1);
  for (let i=caps.start;i<caps.start+caps.count;i+=3) (p.getZ(i) > 0 ? front : rest).push(i);
  plateGeo.clearGroups();
  // rebuild as non-indexed groups: 0 front, 1 back, 2 sides
  const order = [...front, ...rest]; const pos = [], uvs = [];
  const push = i => { for (let k=0;k<3;k++){ pos.push(p.getX(i+k),p.getY(i+k),p.getZ(i+k)); uvs.push(u.getX(i+k),u.getY(i+k)); } };
  order.forEach(push); for (let i=sides.start;i<sides.start+sides.count;i+=3) push(i);
  plateGeo.setAttribute('position', new T.Float32BufferAttribute(pos,3)); plateGeo.setAttribute('uv', new T.Float32BufferAttribute(uvs,2));
  plateGeo.addGroup(0, front.length*3, 0); plateGeo.addGroup(front.length*3, rest.length*3, 1); plateGeo.addGroup((front.length+rest.length)*3, sides.count, 2);
  plateGeo.computeVertexNormals(); creased(plateGeo);   // studio-real style: smooth bevels, crisp edges
}
const plate = part(plateGeo, ['plate_front','plate_back','plate_side']); plate.name = 'WallPlate'; plate.position.z = -DEP - BT; model.add(plate);
const FZ = 0;                                         // plate front surface sits at z = 0
// raised lip round the opening
[[OW+.24,.12,0,OH/2+.06],[OW+.24,.12,0,-OH/2-.06],[.12,OH,-OW/2-.06,0],[.12,OH,OW/2+.06,0]].forEach(([w,h,x,y])=>{
  const b = part(new T.BoxGeometry(w,h,.08), 'rim'); b.position.set(x,y,FZ+.04); model.add(b); });
// switch body seen through the opening
const body = part(new T.BoxGeometry(OW,OH,.3), ['recess','recess','recess','recess','recess','recess']); body.position.z = FZ-.32; model.add(body);

// ---------- toggle lever (tapered, pivots in the opening) ----------
const lev = new T.Group(); lev.name = 'Toggle'; lev.position.set(0,0,FZ-.12); model.add(lev);
const lg = new T.BoxGeometry(.6, .36, 1.45); lg.translate(0,0,.72);
{ const p = lg.attributes.position; for (let i=0;i<p.count;i++){ if (p.getZ(i) > 1){ p.setX(i, p.getX(i)*.86); p.setY(i, p.getY(i)*.8); } } lg.computeVertexNormals(); }
// faces: +x,-x sides, +y (top face: ON when the lever is down... reads on the visible face), -y, +z tip, -z root
const lever = part(lg, ['lever_side','lever_side','lever_off','lever_on','lever_side','lever_side']); lev.add(lever);

// screws: low-poly domed heads
[2.43, -2.43].forEach(y=>{
  const s = part(new T.CylinderGeometry(.2,.23,.08,8), ['plate_side','screw','plate_side']); s.rotation.set(Math.PI/2, Math.PI/2, 0); s.position.set(0,y,FZ+.04); s.name='Screw'; model.add(s); });

// ---------- glow-in-the-dark print: an unlit green layer over the pale grey Dark Mode words ----------
const [GW, GH, GY] = SD.glow;
// the glow print, drawn with the same words in the same place as the plate's Dark Mode, plus a soft bloom
const GC = document.createElement('canvas'), GPX = GW/PW*150, GPY = GH/PH*252;   // the plane's size in sheet px
GC.width = Math.round(GPX*SC); GC.height = Math.round(GPY*SC);
const glowTex = new T.CanvasTexture(GC); glowTex.encoding = T.sRGBEncoding;
function paintGlow(){ const x = GC.getContext('2d'); x.clearRect(0, 0, GC.width, GC.height);
  const cx = GC.width/2, cy = (WORD_Y[1] - (252/2 + (-GY)/PH*252 - GPY/2))*SC;
  x.shadowColor = 'rgba(125,255,90,.9)'; x.shadowBlur = 6*SC; words(x, 'Dark', 'Mode', cx, cy, SC, '#9dff7a');
  x.shadowBlur = 0; words(x, 'Dark', 'Mode', cx, cy, SC, '#c9ffb4'); glowTex.needsUpdate = true; }
paintGlow(); loadFont().then(paintGlow);
const glowMat = new T.MeshBasicMaterial({map:glowTex, transparent:true, opacity:0, depthWrite:false, name:'GlowInTheDark'});
const glowMesh = new T.Mesh(new T.PlaneGeometry(GW, GH), glowMat); glowMesh.name = 'GlowPrint';
glowMesh.position.set(0, GY, FZ+.006); glowMesh.renderOrder = 2; model.add(glowMesh);
const glowLight = new T.PointLight(0x7dff5a, 0, 2.6, 2); glowLight.position.set(0, GY, FZ+.6); model.add(glowLight);
let glow = 0, glowGoal = 0;
function setGlow(v){ glow = v; glowMat.opacity = v; glowLight.intensity = .45*v; }

// ---------- mode state ----------
const DOWN = 52, UP = -52, deg = Math.PI/180;
let mode = 'light', ang = UP, goal = UP, stage = null;
const LS = { x: UP, v: 0 };   // the lever on a spring: it snaps over and bounces on its stop
const rootEl = document.documentElement;
function setMode(m){
  mode = m; ROOT_MODE(m); look(m);
  ROOT.querySelectorAll('[data-m]').forEach(b=>b.setAttribute('aria-pressed', b.dataset.m === m));
}
// how the model looks (lever, room light, glow), apart from the site theme
function look(m){
  goal = m === 'dark' ? DOWN : UP;
  view.classList.toggle('dark', m === 'dark');
  const k = m === 'dark' ? .04 : .9;   // realistic stage: the scene's lights are scaled down a little (see realize)
  hemi.intensity = m === 'dark' ? .03*k : .78*k; sun.intensity = m === 'dark' ? .012 : 1.1; rim.intensity = m === 'dark' ? .01 : .2*k;
  stage?.setEnv(m === 'dark' ? .03 : 1);
  glowGoal = m === 'dark' ? 1 : 0;
}
function ROOT_MODE(m){ rootEl.setAttribute('data-theme', m); }
lev.rotation.x = ang*deg;

// ---------- camera views + controls ----------
const ctr = new T.OrbitControls(cam, renderer.domElement);
ctr.enableDamping = true; ctr.minDistance = 4; ctr.maxDistance = 60;
const V = { lever:[[0,-.4,5],[0,-.8,0]], front:[[0,0,25],[0,0,0]], hero:[[10,4,21],[0,-.2,0]], side:[[22,2,2],[0,0,0]], close:[[3.6,2.6,10.5],[0,-.3,0]] };
let tween = null;
function go(k){ const [p,t] = V[k]; tween = {p0:cam.position.clone(), t0:ctr.target.clone(), p:new T.Vector3(...p), t:new T.Vector3(...t), s:performance.now()}; }
cam.position.set(...V.front[0]); ctr.target.set(...V.front[1]);

function size(){ const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return;
  renderer.setPixelRatio(Math.min(devicePixelRatio,2)); renderer.setSize(w,h,false); cam.aspect = w/h; cam.fov = cam.aspect < 1.3 ? 2*Math.atan(Math.tan(12.5*Math.PI/180)*1.3/cam.aspect)*180/Math.PI : 25; cam.updateProjectionMatrix(); }
function draw(){ renderer.render(scene,cam); }
const ro = new ResizeObserver(size); ro.observe(view);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
let last = performance.now();
function loop(now){
  if (ROOT.hidden){ requestAnimationFrame(loop); return; }
  const dt = Math.min(.05,(now-last)/1000); last = now;
  if (tween){ const k = Math.min(1,(now-tween.s)/700), e = k<.5?2*k*k:1-((-2*k+2)**2)/2;
    cam.position.lerpVectors(tween.p0,tween.p,e); ctr.target.lerpVectors(tween.t0,tween.t,e); if(k===1) tween=null; }
  if (glow !== glowGoal){ const step = glowGoal > glow ? dt*.9 : dt*5; setGlow(glowGoal > glow ? Math.min(glowGoal, glow+step) : Math.max(glowGoal, glow-step)); }
  if (reduce){ if (Math.abs(goal-ang) > .05){ ang += (goal-ang)*Math.min(1, dt*60); lev.rotation.x = ang*deg; } }
  else if (Math.abs(goal - LS.x) > .02 || Math.abs(LS.v) > .02){
    // over-centre toggle: a stiff spring snaps it across, and it can't pass the stop, so it bounces back off it
    ang = spring(LS, goal, dt, 900, 16);
    if (Math.abs(ang) > Math.abs(goal) && Math.sign(ang) === Math.sign(goal)){ LS.x = ang = goal + (goal - ang)*.3; LS.v *= -.35; }
    lev.rotation.x = ang*deg; }
  ctr.update(); draw(); requestAnimationFrame(loop);
}
// a wall behind the plate takes its shadow; the glow print stays unlit
stage = realize(T, renderer, scene, { unit: .53, ground: false, wall: -DEP - 2*BT - .01 });
glowMesh.castShadow = glowMesh.receiveShadow = false;
look(mode);
document.getElementById('switch-load').remove(); size(); requestAnimationFrame(loop);

// ---------- click the switch to flip it ----------
const ray = new T.Raycaster(), ptr = new T.Vector2(); let downAt = null;
renderer.domElement.addEventListener('pointerdown', e=>{ downAt = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', e=>{
  if (!downAt || Math.hypot(e.clientX-downAt[0], e.clientY-downAt[1]) > 5) return;
  const r = renderer.domElement.getBoundingClientRect(); ptr.set(((e.clientX-r.left)/r.width)*2-1, -((e.clientY-r.top)/r.height)*2+1);
  ray.setFromCamera(ptr, cam); if (ray.intersectObjects(model.children, true).length) setMode(mode === 'dark' ? 'light' : 'dark'); });

// ---------- buttons ----------
const press = (el,on)=>el.setAttribute('aria-pressed', on);
ROOT.querySelectorAll('[data-m]').forEach(b=>b.addEventListener('click',()=>setMode(b.dataset.m)));
ROOT.querySelectorAll('[data-v]').forEach(b=>b.addEventListener('click',()=>{
  ROOT.querySelectorAll('[data-v]').forEach(x=>press(x,x===b)); go(b.dataset.v); }));

const sbtn = document.getElementById('switch-spin');
ctr.autoRotateSpeed = 1.4; ctr.autoRotate = !matchMedia('(prefers-reduced-motion: reduce)').matches; sbtn.setAttribute('aria-pressed', ctr.autoRotate);
sbtn.addEventListener('click',()=>{ ctr.autoRotate = !ctr.autoRotate; sbtn.setAttribute('aria-pressed', ctr.autoRotate); });
// after every tab change (see RESET_EVENT in useThree), with no easing: the shop card always shows
// the default light-mode switch, and its own page shows the switch as the site theme stands.
// The site theme itself is left alone.
window.addEventListener('rtr-reset', (e)=>{
  const m = e.detail?.shop ? 'light' : mode; look(m);
  ang = goal; LS.x = goal; LS.v = 0; lev.rotation.x = ang*deg; setGlow(glowGoal);
  if (tween) tween.s = -1e9;
});
window.__switch = { scene, model, cam, ctr, renderer, draw, V, go, size, setMode, setGlow, setSpin:(v)=>{ctr.autoRotate=v;}, setAngle:(a)=>{ ang = goal = a; LS.x = a; LS.v = 0; lev.rotation.x = a*deg; }, hemi, sun };

}
