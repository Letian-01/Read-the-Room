// Shared plush doormat: a rounded, bevelled low-poly mat with shell fur, printed
// with the user's artwork. Crisp geometry at full resolution; only the print is
// pixelated (shrunk to 320 texels wide, NearestFilter), like the other products.
// Each mat supplies its artwork, what to draw over it, and what clicks on the print do.
//   key:    id prefix; the page provides #p-<key>, #<key>-view, #<key>-load, #<key>-spin
//   src:    artwork, 724 x 447
//   paint:  (ctx) => draw extra marks over the artwork, in artwork pixels
//   onPick: (u, v) => a click on the printed top, in artwork pixels
import { asReal, realize, smooth, spring } from './real';

export function createPlushMat(T, { key, src, paint, onPick }) {

const ROOT = document.getElementById('p-' + key);

// ---------- textures: loaded at full size, then shrunk to PS1 size ----------
let seed = 7;
const rnd = ()=>{ seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
const canvas = (w,h)=>{ const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
const nearest = (t)=>smooth(T, t);
// shrink a big canvas into a small one; NearestFilter then shows those texels as hard pixels
function shrink(big, small){ const x = small.getContext('2d'); x.imageSmoothingQuality = 'high'; x.clearRect(0,0,small.width,small.height); x.drawImage(big, 0, 0, small.width, small.height); }

const PW = 724, PH = 447;
const art = new Image(); art.src = src;
const big = canvas(PW*2, PH*2), small = canvas(PW*2, PH*2);   // studio-real style: the print at twice the artwork's size, so the printed type is crisp
const topMap = nearest(new T.CanvasTexture(small));
function paintTop(){
  const x = big.getContext('2d'); x.setTransform(2, 0, 0, 2, 0, 0); x.imageSmoothingQuality = 'high';
  x.fillStyle = '#efefed'; x.fillRect(0, 0, PW, PH);
  if (art.complete && art.naturalWidth) x.drawImage(art, 0, 0, PW, PH);
  x.save(); paint(x); x.restore();
  shrink(big, small); fluff(small); topMap.needsUpdate = true;
}
// plush speckle: every texel gets a fixed random lift or shadow, so even flat-on the print reads as pile
function fluff(c){
  const x = c.getContext('2d'), d = x.getImageData(0, 0, c.width, c.height), a = d.data; seed = 21;
  for (let i = 0; i < a.length; i += 4){ const k = .9 + rnd()*.13; a[i] = Math.min(255, a[i]*k); a[i+1] = Math.min(255, a[i+1]*k); a[i+2] = Math.min(255, a[i+2]*k); }
  x.putImageData(d, 0, 0);
}
art.onload = ()=>{ paintTop(); document.getElementById(key + '-load')?.remove(); };
paintTop();

// plush pile seen from the side: off-white with soft grey tufts
function pileTex(){
  const c = canvas(256, 32), x = c.getContext('2d'); x.fillStyle = '#ecebe8'; x.fillRect(0, 0, 256, 32);
  seed = 3; for (let i = 0; i < 700; i++){ x.fillStyle = rnd() < .5 ? '#d4d2cd' : '#fbfbfa'; x.fillRect(rnd()*256, rnd()*28, 2 + rnd()*3, 3 + rnd()*5); }
  fluff(c); return nearest(new T.CanvasTexture(c));
}
// fur mask: one random value per texel, clumped a little so tufts stand together
function furTex(w, h){
  const c = canvas(w, h), x = c.getContext('2d'), d = x.createImageData(w, h), a = d.data; seed = 5;
  const cw = Math.ceil(w/3)+1, clump = Array.from({length: cw*(Math.ceil(h/3)+1)}, ()=>rnd());
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++){
    const v = Math.min(1, .55*rnd() + .55*clump[((j/3)|0)*cw + ((i/3)|0)]) * 255, o = (j*w + i)*4;
    a[o] = a[o+1] = a[o+2] = v; a[o+3] = 255; }
  x.putImageData(d, 0, 0); return smooth(T, new T.CanvasTexture(c), false);
}
function rubberTex(){
  const c = canvas(128, 128), x = c.getContext('2d'); x.fillStyle = '#8f8d89'; x.fillRect(0, 0, 128, 128);
  x.fillStyle = '#a3a19c'; for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++){ x.beginPath(); x.arc(8 + i*16, 8 + j*16, 4, 0, 7); x.fill(); }
  const t = nearest(new T.CanvasTexture(c)); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(4, 3); return t;
}

const SNAP = { value: new T.Vector2(160,120) };
function snap(m){ m.onBeforeCompile = sh=>{ sh.uniforms.uSnap = SNAP;
  sh.vertexShader = 'uniform vec2 uSnap;\n' + sh.vertexShader.replace('#include <project_vertex>',
   '#include <project_vertex>\n vec2 sp = gl_Position.xy / gl_Position.w; sp = floor(sp * uSnap + .5) / uSnap; gl_Position.xy = sp * gl_Position.w;'); }; return m; }
// realistic style: plush pile with a soft sheen, and a latex backing
const TOP = asReal(T, new T.MeshLambertMaterial({map:topMap, name:'MatPrint'}), 'fur');
const SIDE = asReal(T, new T.MeshLambertMaterial({map:pileTex(), name:'MatPile'}), 'fur');
const RUB = asReal(T, new T.MeshLambertMaterial({map:rubberTex(), name:'MatBacking'}), 'rubber');

// ---------- scene ----------
const view = document.getElementById(key + '-view');
const renderer = new T.WebGLRenderer({antialias:true, alpha:true, preserveDrawingBuffer:true});
renderer.outputEncoding = T.sRGBEncoding; renderer.setClearColor(new T.Color(0xffffff), 0);
view.prepend(renderer.domElement);
const scene = new T.Scene();
const cam = new T.PerspectiveCamera(30, 1, .1, 200);
scene.add(new T.HemisphereLight(0xffffff, 0xb9b4c8, 1.0));
const sun = new T.DirectionalLight(0xfff4e0, .7); sun.position.set(-6, 14, 9); scene.add(sun);
const rim = new T.DirectionalLight(0xdfe8ff, .25); rim.position.set(8, 4, -10); scene.add(rim);
const model = new T.Group(); model.name = 'PlushDoormat'; scene.add(model);

// ---------- plush mat: a rounded rectangle, extruded with one soft bevel; 3 segments per corner keeps it low-poly ----------
const W = 12, D = W * PH / PW, R = .62, TH = .38, BV = .14;
const shape = new T.Shape(), hw = W/2 - BV, hd = D/2 - BV, r = R - BV;
shape.moveTo(-hw + r, -hd); shape.lineTo(hw - r, -hd); shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
shape.lineTo(hw, hd - r); shape.quadraticCurveTo(hw, hd, hw - r, hd); shape.lineTo(-hw + r, hd);
shape.quadraticCurveTo(-hw, hd, -hw, hd - r); shape.lineTo(-hw, -hd + r); shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);
const matGeo = new T.ExtrudeGeometry(shape, { depth: TH - 2*BV*.8, bevelEnabled: true, bevelThickness: BV*.8, bevelSize: BV, bevelSegments: 1, curveSegments: 3 });
// caps (group 0) get UVs straight from the outline so the print fills the top; sides keep a wrapped pile strip
{ const p = matGeo.attributes.position, uvA = matGeo.attributes.uv, idx = matGeo.index;
  const sideLen = 2*(W + D);
  for (let i = 0; i < p.count; i++) uvA.setXY(i, (p.getX(i) + W/2)/W, (p.getY(i) + D/2)/D);
  for (const g of matGeo.groups) if (g.materialIndex === 1) for (let k = g.start; k < g.start + g.count; k++){
    const v = idx ? idx.getX(k) : k, x = p.getX(v), y = p.getY(v);
    uvA.setXY(v, ((Math.atan2(y, x) / (2*Math.PI) + .5) * sideLen / 3) % 1, (p.getZ(v) + BV) / TH); }
  uvA.needsUpdate = true; }
matGeo.rotateX(-Math.PI/2); matGeo.translate(0, BV*.8 + .06, 0);
const matMesh = new T.Mesh(matGeo, [TOP, SIDE]); matMesh.name = 'PlushMat'; model.add(matMesh);

// ---------- fur: stacked shells of the top outline, each cut by the fur mask at a higher threshold ----------
// Same print texture on every shell, so the design stays put while the pile stands up off the surface.
const FUR = furTex(1448, 894), SHELLS = 10, PILE = .09;   // realistic style: finer strands, more shells   // one fur texel per print texel keeps the ink crisp
const topY = TH + .06, grow = (W - BV*.4) / (W - 2*BV);
const fur = new T.Group(); fur.name = 'Fur'; model.add(fur);
for (let i = 1; i <= SHELLS; i++){
  const k = i / SHELLS, g = new T.ShapeGeometry(shape, 3), gp = g.attributes.position, gu = g.attributes.uv;
  const sc = 1 + (grow - 1) * Math.min(1, k*1.6);   // lower shells creep out over the bevel, like fibres at the edge
  for (let v = 0; v < gp.count; v++){ gp.setXY(v, gp.getX(v)*sc, gp.getY(v)*sc); gu.setXY(v, (gp.getX(v) + W/2)/W, (gp.getY(v) + D/2)/D); }
  g.rotateX(-Math.PI/2);
  const base = new T.MeshLambertMaterial({ map: topMap, alphaMap: FUR, alphaTest: .4 + .45*k, side: T.DoubleSide, name: 'FurShell' + i });
  base.color.setScalar(.84 + .14*k);    // roots in shadow, tips catch the light
  const m = asReal(T, base, 'fur');
  const shell = new T.Mesh(g, m); shell.userData.noShadow = true; shell.userData.k = k; shell.position.y = topY - .02 + PILE * k; fur.add(shell);
}
TOP.color.setScalar(.78);   // the base under the pile
// thin grey latex backing peeking out underneath
const backEdge = new T.Mesh(new T.ExtrudeGeometry(shape, { depth: .06, bevelEnabled: false, curveSegments: 3 }), RUB);
backEdge.rotation.x = -Math.PI/2; backEdge.scale.set(1.012, 1.012, 1); backEdge.name = 'Backing'; model.add(backEdge);
// lie it slightly askew, like it was kicked into place
model.rotation.y = -.05;

// ---------- camera views + controls ----------
const ctr = new T.OrbitControls(cam, renderer.domElement);
ctr.enableDamping = true; ctr.target.set(0,.4,0); ctr.minDistance = 6; ctr.maxDistance = 60; ctr.autoRotateSpeed = 1.4;
const V = { hero:[[12,13,18.5],[0,.2,0]], top:[[0,25,.01],[0,0,0]], edge:[[2,1.4,18],[0,.4,0]], close:[[0,10.5,14.5],[0,.3,1.1]] };
let tween = null;
function go(k){ const [pp,t] = V[k]; tween = {p0:cam.position.clone(), t0:ctr.target.clone(), p:new T.Vector3(...pp), t:new T.Vector3(...t), s:performance.now()}; }
cam.position.set(...V.hero[0]);

// ---------- render: draw small, then band, dither and grain (same pass as the coaster) ----------
let lofi = false, spin = true, LINES = 270;  // crisp geometry at full res; only the textures are pixelated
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
        col += (hash(px)-.5)*.045;
        col = floor(col*15. + bay(px)) / 15.;
        col = mix(col, col*vec3(1.02,1.,.97), .6); }
      float obj = step(.004, c.a);
      gl_FragColor = mix(uBg, vec4(clamp(col,0.,1.),1.), obj); }`, depthTest:false, depthWrite:false });
const quad = new T.Mesh(new T.PlaneGeometry(2,2), post); const pScene = new T.Scene(); pScene.add(quad); const pCam = new T.Camera();
function size(){ const w = view.clientWidth, h = view.clientHeight; if (!w || !h) return;
  renderer.setPixelRatio(lofi ? LINES/h : Math.min(devicePixelRatio,2)); renderer.setSize(w,h,false);
  const bw = renderer.domElement.width, bh = renderer.domElement.height; rt.setSize(bw,bh); post.uniforms.uRes.value.set(bw,bh);
  SNAP.value.set(lofi ? bw/2 : 4096, lofi ? bh/2 : 4096); post.uniforms.uOn.value = lofi ? 1 : 0;
  cam.aspect = w/h; cam.fov = cam.aspect < 1.3 ? 2*Math.atan(Math.tan(12.5*Math.PI/180)*1.3/cam.aspect)*180/Math.PI : 25; cam.updateProjectionMatrix(); }
function draw(){ if (!lofi){ renderer.render(scene,cam); return; } renderer.setRenderTarget(rt); renderer.render(scene,cam); renderer.setRenderTarget(null); renderer.render(pScene,pCam); }
const ro = new ResizeObserver(size); ro.observe(view);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (reduce){ spin = false; document.getElementById(key + '-spin').setAttribute('aria-pressed','false'); }
ctr.autoRotate = spin;

const PRESS = { x: 0, v: 0 }; let lastT = performance.now();
function loop(now){
  if (ROOT.hidden){ requestAnimationFrame(loop); return; }
  const dt = Math.min(.05, (now - lastT)/1000); lastT = now;
  if (Math.abs(PRESS.x) > 1e-4 || Math.abs(PRESS.v) > 1e-4){
    // the pile flattens under a step and springs back up, the tips first
    spring(PRESS, 0, dt, 60, 7); fur.children.forEach(sh=>{ sh.position.y = topY - .02 + PILE*sh.userData.k*(1 - Math.min(.85, Math.max(-.3, PRESS.x))); }); }
  if (tween){ const k = Math.min(1,(now-tween.s)/700), e = k<.5?2*k*k:1-((-2*k+2)**2)/2;
    cam.position.lerpVectors(tween.p0,tween.p,e); ctr.target.lerpVectors(tween.t0,tween.t,e); if(k===1) tween=null; }
  ctr.update(); post.uniforms.uT.value = (now*.001)%10; draw(); requestAnimationFrame(loop);
}
realize(T, renderer, scene, { unit: 2.5, ground: 0 });
size(); requestAnimationFrame(loop);

// ---------- clicks on the printed top go to the mat's own handler (a drag is not a click) ----------
const press = (el,on)=>el.setAttribute('aria-pressed', on);
const ray = new T.Raycaster(), ptr = new T.Vector2(); let downAt = null;
renderer.domElement.addEventListener('pointerdown', e=>{ downAt = [e.clientX, e.clientY]; });
renderer.domElement.addEventListener('pointerup', e=>{
  if (!downAt || Math.hypot(e.clientX - downAt[0], e.clientY - downAt[1]) > 5) return; downAt = null;
  const r = renderer.domElement.getBoundingClientRect();
  ptr.set((e.clientX - r.left)/r.width*2 - 1, -(e.clientY - r.top)/r.height*2 + 1); ray.setFromCamera(ptr, cam);
  const hit = ray.intersectObject(matMesh)[0];
  if (!hit || hit.face.materialIndex !== 0 || hit.face.normal.y < .5) return;
  PRESS.v += 9;
  const u = hit.uv.x*PW, v = (1 - hit.uv.y)*PH;
  onPick(u, v);
});

ROOT.querySelectorAll('[data-v]').forEach(b=>b.addEventListener('click',()=>{
  ROOT.querySelectorAll('[data-v]').forEach(x=>press(x,x===b)); go(b.dataset.v); }));
const sb = document.getElementById(key + '-spin');
sb.addEventListener('click',()=>{ spin = !spin; ctr.autoRotate = spin; press(sb, spin); });

// back to the default state after every tab change (see RESET_EVENT in useThree), with no easing
window.addEventListener('rtr-reset', ()=>{ if (tween) tween.s = -1e9; });

return { ROOT, repaint: paintTop, press, scene, model, cam, ctr, renderer, go, V, size, draw, setSpin:(v)=>{spin=v;ctr.autoRotate=v;} };
}

// a click near a box in artwork pixels
export const inBox = (u, v, [x,y,w,h])=>u > x-6 && u < x+w+6 && v > y-8 && v < y+h+8;
