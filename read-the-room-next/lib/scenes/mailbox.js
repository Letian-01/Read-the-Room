// New Mail (RTR-ENT-02): a black post mailbox with an "Unsubscribe" geocache box stuck to its side,
// after the user's mockup (pic 2) and the clear snap-lid container in pic 1.
// The container is its own object: a clear tub on four grey foam adhesive pads, so a thin gap shows
// between it and the steel, with its own lid, blue gasket and four snap latches. Built in 3D, the
// tub sits flat on the mailbox wall and turns with it, so the mockup's mismatched perspective is gone.
// Crisp low-poly geometry at full resolution; only the small paper textures are pixelated.
// Units are inches; the ground is y = 0. The door faces -x, the flag side faces +z.
export function initMailbox(T) {
const ROOT = document.getElementById('p-mailbox');
const view = document.getElementById('mailbox-view');

// ---------- textures: painted large, shrunk to texel size ----------
const canvas = (w, h)=>{ const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const nearest = (t)=>{ t.magFilter = T.NearestFilter; t.minFilter = T.NearestFilter; t.generateMipmaps = false; t.encoding = T.sRGBEncoding; return t; };
function shrink(big, small){ const x = small.getContext('2d'); x.imageSmoothingQuality = 'high'; x.clearRect(0, 0, small.width, small.height); x.drawImage(big, 0, 0, small.width, small.height); }
const FONT = '"RTR Myriad", "Myriad Pro", Helvetica, Arial, sans-serif';

// the lid sticker: white label, "Unsubscribe" in black, reading left to right on the landscape lid
const LBig = canvas(640, 256), LSmall = canvas(140, 56), labelMap = nearest(new T.CanvasTexture(LSmall));
function paintLabel(){
  const x = LBig.getContext('2d');
  x.fillStyle = '#f4f4f2'; x.fillRect(0, 0, 640, 256);
  x.strokeStyle = '#d9d9d6'; x.lineWidth = 10; x.strokeRect(5, 5, 630, 246);
  x.save(); x.translate(320, 128);
  x.fillStyle = '#1b1b1b'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.font = `150px ${FONT}`; const w = x.measureText('Unsubscribe').width;
  x.font = `${Math.floor(150*Math.min(1, 560/w))}px ${FONT}`; x.fillText('Unsubscribe', 0, 6);
  x.restore();
  shrink(LBig, LSmall); labelMap.needsUpdate = true;
}
// the slip inside: a geocache-style log sheet, a heading bar and ruled lines
const SBig = canvas(240, 320), SSmall = canvas(30, 40), slipMap = nearest(new T.CanvasTexture(SSmall));
{ const x = SBig.getContext('2d');
  x.fillStyle = '#f1f0ea'; x.fillRect(0, 0, 240, 320);
  x.fillStyle = '#333333'; x.fillRect(24, 24, 150, 22);
  x.fillStyle = '#9a9a96'; for (let y = 78; y < 300; y += 26) x.fillRect(24, y, 192, 5);
  x.strokeStyle = '#333333'; x.lineWidth = 5; for (let y = 64; y < 300; y += 52) x.strokeRect(194, y, 20, 20);
  shrink(SBig, SSmall); slipMap.needsUpdate = true; }
paintLabel();
new FontFace('RTR Myriad', 'url(/fonts/MyriadPro-Regular.otf)').load()
  .then(f=>{ document.fonts.add(f); paintLabel(); }).catch(()=>{})
  .finally(()=>document.getElementById('mailbox-load')?.remove());

// ---------- materials ----------
const STEEL = new T.MeshPhongMaterial({ color: 0x080808, specular: 0x5a5a5a, shininess: 34, flatShading: true, name: 'BlackSteel' });
const STEEL2 = new T.MeshPhongMaterial({ color: 0x050505, specular: 0x404040, shininess: 30, flatShading: true, name: 'BlackTrim' });
// the box, post and bracket are light grey painted steel (the user's call); only the flag hardware stays black
const GREY = new T.MeshPhongMaterial({ color: 0x9c9c9a, specular: 0x4a4a4a, shininess: 34, flatShading: true, name: 'GreySteel' });
const GREY2 = new T.MeshPhongMaterial({ color: 0x80807e, specular: 0x3a3a3a, shininess: 30, flatShading: true, name: 'GreyTrim' });
const RED = new T.MeshPhongMaterial({ color: 0xd8282a, specular: 0x552222, shininess: 26, flatShading: true, name: 'Flag' });
const FOAM = new T.MeshLambertMaterial({ color: 0x8c8c8c, name: 'AdhesivePad' });
const GASKET = new T.MeshLambertMaterial({ color: 0x3a69a3, name: 'Gasket' });
const CLEAR = new T.MeshPhongMaterial({ color: 0xeef3f6, specular: 0xffffff, shininess: 90, transparent: true, opacity: .32,
  side: T.DoubleSide, depthWrite: false, flatShading: true, name: 'ClearTub' });
const FROST = new T.MeshPhongMaterial({ color: 0xf2f6f8, specular: 0xffffff, shininess: 70, transparent: true, opacity: .5,
  side: T.DoubleSide, depthWrite: false, flatShading: true, name: 'ClearLid' });
const LABEL = new T.MeshLambertMaterial({ map: labelMap, name: 'Label' });
const SLIP = new T.MeshLambertMaterial({ map: slipMap, side: T.DoubleSide, name: 'LogSheet' });
const WOOD = new T.MeshLambertMaterial({ color: 0xc9a77a, flatShading: true, name: 'Pencil' });
const LEAD = new T.MeshLambertMaterial({ color: 0x333333, flatShading: true, name: 'Lead' });

// ---------- scene ----------
const renderer = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
renderer.outputEncoding = T.sRGBEncoding; renderer.setClearColor(new T.Color(0xffffff), 0);
view.prepend(renderer.domElement);
const scene = new T.Scene();
const cam = new T.PerspectiveCamera(30, 1, .5, 600);
scene.add(new T.HemisphereLight(0xffffff, 0x8f8a9e, .6));
const sun = new T.DirectionalLight(0xfff4e0, .95); sun.position.set(-8, 14, 10); scene.add(sun);
const rim = new T.DirectionalLight(0xdfe8ff, .45); rim.position.set(10, 6, -9); scene.add(rim);
const model = new T.Group(); model.name = 'NewMail'; scene.add(model);
const mesh = (geo, mat, name)=>{ const m = new T.Mesh(geo, mat); if (name) m.name = name; return m; };

// ---------- the mailbox: a steel tunnel, 17" long and 7" wide, flat sides and an arched roof ----------
const L = 17, HW = 3.5, SIDE_H = 5.5, Y0 = 34;           // length, half width, height of the flat sides, floor height
function tunnel(hw, sh, seg = 8){                          // the profile in (z, y), floor at y = 0
  const s = new T.Shape(); s.moveTo(-hw, 0); s.lineTo(hw, 0); s.lineTo(hw, sh);
  for (let i = 1; i <= seg; i++){ const a = i/seg*Math.PI; s.lineTo(hw*Math.cos(a), sh + hw*Math.sin(a)); }
  s.closePath(); return s;
}
// extrude the profile along the box's length (world x)
function alongX(shape, len){
  const g = new T.ExtrudeGeometry(shape, { depth: len, bevelEnabled: false });
  g.rotateY(Math.PI/2); return g;                          // shape x -> world -z (symmetric), extrusion -> world x
}
const box = new T.Group(); box.name = 'Mailbox'; box.position.y = Y0; model.add(box);
const body = mesh(alongX(tunnel(HW, SIDE_H), L - .3), GREY, 'Body'); body.position.x = -L/2 + .3; box.add(body);
// rolled rear hem and the door: a slightly larger arch, its own seam showing against the body
const hem = mesh(alongX(tunnel(HW + .08, SIDE_H + .04), .25), GREY2, 'RearHem'); hem.position.set(L/2 - .25, -.04, 0); box.add(hem);
const door = new T.Group(); door.name = 'Door'; door.position.set(-L/2 + .3, -.06, 0); box.add(door);
door.add(mesh(alongX(tunnel(HW + .12, SIDE_H + .06), .2), GREY, 'DoorPlate')); door.children[0].position.x = -.24;
// raised arched panel pressed into the door, and the pull at the top
const panel = mesh(alongX(tunnel(2.5, 3.6, 6), .08), GREY, 'DoorPanel'); panel.position.set(-.31, 1.2, 0); door.add(panel);
const pull = mesh(new T.BoxGeometry(.5, .45, 1.3), GREY2, 'DoorPull'); pull.position.set(-.42, SIDE_H + HW - .25, 0); door.add(pull);
// a stiffening rib pressed along each side, and the screws that hold the floor
for (const sz of [1, -1]){
  // on the flag side the rib stops short of the cache, so the tub's pads sit on flat steel
  const r0 = -7, r1 = sz > 0 ? 3.7 : 7.8;
  const rib = mesh(new T.BoxGeometry(r1 - r0, .22, .08), GREY2, 'Rib'); rib.position.set((r0 + r1)/2, 1.25, sz*(HW + .03)); box.add(rib);
  for (const sx of [-6.6, -2.2, 2.2, 6.6]){ const s = mesh(new T.CylinderGeometry(.13, .13, .08, 6), GREY2, 'Screw'); s.rotation.x = Math.PI/2; s.position.set(sx, .45, sz*(HW + .03)); box.add(s); }
}

// ---------- the red flag high on the +z side, on the roof's shoulder: pivot near the door, the blade toward the rear ----------
// (placed by the user) the mount leans with the curve of the roof, so the flag lies flat against it
const FLAG_Y = SIDE_H + 1.9, FLAG_TILT = Math.asin((FLAG_Y - SIDE_H)/HW);
const flagMount = new T.Group(); flagMount.name = 'FlagMount'; flagMount.rotation.x = -FLAG_TILT;
flagMount.position.set(-4.3, SIDE_H + (HW + .26)*Math.sin(FLAG_TILT), (HW + .26)*Math.cos(FLAG_TILT)); box.add(flagMount);
const flag = new T.Group(); flag.name = 'Flag'; flagMount.add(flag);
{ const hub = mesh(new T.CylinderGeometry(.42, .42, .3, 8), STEEL2, 'FlagHub'); hub.rotation.x = Math.PI/2; hub.position.z = -.12; flag.add(hub);
  const arm = mesh(new T.BoxGeometry(7.4, .5, .12), RED, 'FlagArm'); arm.position.set(3.5, 0, 0); flag.add(arm);
  const blade = new T.Shape(); blade.moveTo(6.6, -.25); blade.lineTo(9.3, -.25); blade.lineTo(9.3, 1.1); blade.lineTo(7.0, 1.1); blade.lineTo(6.6, .5); blade.closePath();
  const bg = new T.ExtrudeGeometry(blade, { depth: .12, bevelEnabled: false }); bg.translate(0, 0, -.06);
  flag.add(mesh(bg, RED, 'FlagBlade'));
  const pin = mesh(new T.CylinderGeometry(.12, .12, .2, 6), STEEL2, 'FlagPin'); pin.rotation.x = Math.PI/2; pin.position.z = .12; flag.add(pin); }

// ---------- post and mounting bracket ----------
// shortened by the user: the post stops just under the bracket, so its height follows the floor height Y0
const POST = Y0 - 2.4;
const post = mesh(new T.CylinderGeometry(1.3, 1.3, POST, 8), GREY, 'Post'); post.position.y = POST/2; model.add(post);
const sleeve = mesh(new T.CylinderGeometry(1.4, 1.4, .7, 8), GREY2, 'PostJoint'); sleeve.position.y = POST*.43; model.add(sleeve);
const collar = mesh(new T.CylinderGeometry(2.1, 1.42, 2.2, 8), GREY2, 'Collar'); collar.position.y = Y0 - 1.35; model.add(collar);
const saddle = mesh(new T.BoxGeometry(9.5, .3, 5.6), GREY2, 'Saddle'); saddle.position.y = Y0 - .15; model.add(saddle);

// ---------- the geocache: a clear snap-lid tub stuck to the side near the rear ----------
// Its own group: origin on the tub's back face, x along the mailbox, y up, z out from the wall.
// landscape (the user's call): long side along the mailbox, so the label reads level
const CW = 7.0, CH = 4.0, CR = .5, DEPTH = 1.9, PAD = .2;
const cache = new T.Group(); cache.name = 'UnsubscribeCache'; cache.position.set(.3, 3.85, HW + PAD); box.add(cache);
// rounded rectangle outline, counter-clockwise
function rr(w, h, r, seg = 3){ const p = [];
  for (const [cx, cy, a0] of [[w/2 - r, h/2 - r, 0], [-w/2 + r, h/2 - r, .5], [-w/2 + r, -h/2 + r, 1], [w/2 - r, -h/2 + r, 1.5]])
    for (let i = 0; i <= seg; i++){ const a = (a0 + i/seg*.5)*Math.PI; p.push([cx + r*Math.cos(a), cy + r*Math.sin(a)]); }
  return p; }
const rrShape = (w, h, r)=>{ const s = new T.Shape(), p = rr(w, h, r); s.moveTo(...p[0]); p.slice(1).forEach(q=>s.lineTo(...q)); s.closePath(); return s; };
// the tub: tapered walls from a smaller back to the full-size rim, and a back face; open at the front
{ const back = rr(CW*.9, CH*.93, CR*.8), rim = rr(CW, CH, CR), pos = [];
  for (let i = 0; i < rim.length; i++){ const j = (i + 1) % rim.length, a = back[i], b = back[j], c = rim[j], d = rim[i];
    pos.push(a[0],a[1],0, b[0],b[1],0, c[0],c[1],DEPTH,  a[0],a[1],0, c[0],c[1],DEPTH, d[0],d[1],DEPTH); }
  for (let i = 0; i < back.length; i++){ const j = (i + 1) % back.length; pos.push(0,0,0, back[j][0],back[j][1],0, back[i][0],back[i][1],0); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals();
  const tub = mesh(g, CLEAR, 'Tub'); tub.renderOrder = 3; cache.add(tub);
  // the rim flange the lid seals on
  const ring = rrShape(CW + .22, CH + .22, CR + .1); ring.holes.push(new T.Path(rr(CW - .04, CH - .04, CR).map(([x, y])=>new T.Vector2(x, y)).reverse()));
  const fl = mesh(new T.ExtrudeGeometry(ring, { depth: .1, bevelEnabled: false }), CLEAR, 'RimFlange'); fl.position.z = DEPTH - .1; fl.renderOrder = 3; cache.add(fl);
  // a nub on each wall for a latch to snap over
  for (const [x, y, w, h] of [[CW/2 + .02, 0, .12, 1.0], [-CW/2 - .02, 0, .12, 1.0], [0, CH/2 + .02, 1.8, .12], [0, -CH/2 - .02, 1.8, .12]]){
    const n = mesh(new T.BoxGeometry(w, h, .14), CLEAR, 'LatchNub'); n.position.set(x*.985, y*.985, DEPTH - .55); n.renderOrder = 3; cache.add(n); } }
// four grey foam adhesive pads in the gap between tub and steel
for (const [x, y] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]){
  const p = mesh(new T.BoxGeometry(.85, .85, PAD), FOAM, 'AdhesivePad'); p.position.set(x*(CW*.45 - .6), y*(CH*.465 - .6), -PAD/2); cache.add(p); }
// what's inside: a folded log sheet and a stub of pencil, as in any geocache
const slip = mesh(new T.PlaneGeometry(2.2, 2.9), SLIP, 'LogSheet'); slip.position.set(-1.2, .2, .35); slip.rotation.set(-.08, .1, Math.PI/2 + .06); slip.renderOrder = 1; cache.add(slip);
{ const pencil = new T.Group(); pencil.name = 'Pencil'; pencil.position.set(1.7, -1.1, .55); pencil.rotation.set(0, .1, Math.PI/2 - .15); cache.add(pencil);
  pencil.add(mesh(new T.CylinderGeometry(.13, .13, 1.6, 6), WOOD));
  const tip = mesh(new T.ConeGeometry(.13, .4, 6), WOOD); tip.position.y = 1.0; pencil.add(tip);
  const lead = mesh(new T.ConeGeometry(.05, .15, 6), LEAD); lead.position.y = 1.15; pencil.add(lead); }

// the lid: frosted plate, blue gasket, raised centre panel with the label, and a latch on each side
const lid = new T.Group(); lid.name = 'Lid'; cache.add(lid);
const LID_Z = DEPTH + .02, LW = CW + .3, LH = CH + .3;
{ const plate = mesh(new T.ExtrudeGeometry(rrShape(LW, LH, CR + .14), { depth: .26, bevelEnabled: false }), FROST, 'LidPlate');
  plate.position.z = LID_Z + .08; plate.renderOrder = 4; lid.add(plate);
  const ring = rrShape(LW - .02, LH - .02, CR + .13); ring.holes.push(new T.Path(rr(LW - .4, LH - .4, CR).map(([x, y])=>new T.Vector2(x, y)).reverse()));
  const gk = mesh(new T.ExtrudeGeometry(ring, { depth: .1, bevelEnabled: false }), GASKET, 'Gasket'); gk.position.z = LID_Z; lid.add(gk);
  const raised = mesh(new T.ExtrudeGeometry(rrShape(LW*.72, LH*.8, CR), { depth: .07, bevelEnabled: false }), FROST, 'LidPanel');
  raised.position.z = LID_Z + .34; raised.renderOrder = 5; lid.add(raised);
  const label = mesh(new T.PlaneGeometry(4.5, 1.8), LABEL, 'Label'); label.position.z = LID_Z + .42; lid.add(label); }
// latches: a flap hinged on each lid edge, folded back over the tub wall onto its nub
const latches = [];
for (const [nx, ny, span, edge] of [[1, 0, 1.3, LW/2], [-1, 0, 1.3, LW/2], [0, 1, 2.2, LH/2], [0, -1, 2.2, LH/2]]){
  const side = new T.Group(); side.rotation.z = Math.atan2(ny, nx); side.position.set(nx*edge, ny*edge, LID_Z + .2); lid.add(side);
  const hinge = new T.Group(); side.add(hinge);
  const flap = mesh(new T.BoxGeometry(.09, span, .95), FROST, 'Latch'); flap.position.set(.05, 0, -.47); flap.renderOrder = 5; hinge.add(flap);
  const grip = mesh(new T.BoxGeometry(.18, span*.8, .12), FROST, 'LatchGrip'); grip.position.set(.1, 0, -.88); grip.renderOrder = 5; hinge.add(grip);
  latches.push(hinge);
}

// ---------- camera views + controls ----------
const ctr = new T.OrbitControls(cam, renderer.domElement);
ctr.enableDamping = true; ctr.minDistance = 12; ctr.maxDistance = 190; ctr.autoRotateSpeed = 1.4;
const V = {
  hero:  [[-24, 47, 37], [0, 35.5, 0]],
  side:  [[2, 38, 42], [1, 37.5, 0]],
  front: [[-44, 40, 4], [0, 37, 0]],
  close: [[13, 42, 25], [.3, 37.5, 4.6]],
  full:  [[-52, 40, 88], [0, 24, 0]],
};
let tween = null;
function go(k){ const [p, t] = V[k]; tween = { p0: cam.position.clone(), t0: ctr.target.clone(), p: new T.Vector3(...p), t: new T.Vector3(...t), s: performance.now() }; }
cam.position.set(...V.hero[0]); ctr.target.set(...V.hero[1]);

function size(){ const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return;
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(w, h, false);
  cam.aspect = w/h; cam.fov = cam.aspect < 1.3 ? 2*Math.atan(Math.tan(12.5*Math.PI/180)*1.3/cam.aspect)*180/Math.PI : 25; cam.updateProjectionMatrix(); }
const ro = new ResizeObserver(size); ro.observe(view);
let spin = !matchMedia('(prefers-reduced-motion: reduce)').matches;
const sb = document.getElementById('mailbox-spin'); sb.setAttribute('aria-pressed', spin); ctr.autoRotate = spin;

// ---------- lid and flag: eased toward their targets ----------
let lidGoal = 0, lidT = 0, flagGoal = 0, flagT = 0;
const ease = (k)=>k < .5 ? 2*k*k : 1 - ((-2*k + 2)**2)/2;
function pose(){
  // first the four latches flip open, then the lid lifts off and tips aside
  const a = ease(Math.min(1, lidT/.45)), b = ease(Math.max(0, (lidT - .45)/.55));
  latches.forEach(h=>{ h.rotation.y = -a*1.9; });
  lid.position.set(-b*.6, 0, b*2.4); lid.rotation.set(0, b*.55, -b*.08);   // swings out to the left
  // raised, the flag swings upright and stands plumb instead of leaning with the roof
  const f = ease(flagT); flag.rotation.z = f*Math.PI/2; flagMount.rotation.x = -FLAG_TILT*(1 - f);
}
function loop(now){
  if (ROOT.hidden){ requestAnimationFrame(loop); return; }
  if (tween){ const k = Math.min(1, (now - tween.s)/700), e = ease(k);
    cam.position.lerpVectors(tween.p0, tween.p, e); ctr.target.lerpVectors(tween.t0, tween.t, e); if (k === 1) tween = null; }
  const step = 1/45;
  if (lidT !== lidGoal){ lidT = lidGoal > lidT ? Math.min(lidGoal, lidT + step) : Math.max(lidGoal, lidT - step); pose(); }
  if (flagT !== flagGoal){ flagT = flagGoal > flagT ? Math.min(flagGoal, flagT + step*1.6) : Math.max(flagGoal, flagT - step*1.6); pose(); }
  ctr.update(); renderer.render(scene, cam); requestAnimationFrame(loop);
}
size(); pose(); requestAnimationFrame(loop);

// ---------- buttons, and clicks on the model ----------
const press = (el, on)=>el.setAttribute('aria-pressed', on);
const lidBtn = document.getElementById('mailbox-lid'), flagBtn = document.getElementById('mailbox-flag');
const setLid = (on)=>{ lidGoal = on ? 1 : 0; press(lidBtn, on); };
const setFlag = (on)=>{ flagGoal = on ? 1 : 0; press(flagBtn, on); };
lidBtn.addEventListener('click', ()=>setLid(!lidGoal));
flagBtn.addEventListener('click', ()=>setFlag(!flagGoal));
ROOT.querySelectorAll('[data-v]').forEach(b=>b.addEventListener('click', ()=>{
  ROOT.querySelectorAll('[data-v]').forEach(x=>press(x, x === b)); go(b.dataset.v); }));
sb.addEventListener('click', ()=>{ spin = !spin; ctr.autoRotate = spin; press(sb, spin); });

const ray = new T.Raycaster(), ptr = new T.Vector2(); let downAt = null;
renderer.domElement.addEventListener('pointerdown', e=>{ downAt = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', e=>{
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5) return;
  const r = renderer.domElement.getBoundingClientRect(); ptr.set(((e.clientX - r.left)/r.width)*2 - 1, -((e.clientY - r.top)/r.height)*2 + 1);
  ray.setFromCamera(ptr, cam);
  const hit = ray.intersectObjects([cache, flag], true)[0];
  if (!hit) return;
  let o = hit.object; while (o && o !== cache && o !== flag) o = o.parent;
  if (o === cache) setLid(!lidGoal); else if (o === flag) setFlag(!flagGoal);
});

// hooks for offline export
window.__mailbox = { scene, model, cam, ctr, renderer, go, V, setLid, setFlag };
}
