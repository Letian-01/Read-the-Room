// blind scene, ported unchanged from the original artifact's inline script.
// Runs once in the browser after the product markup is mounted.
import { asReal, realize, spring } from './real';
import { hiAtlas, text, roundRect, grain } from './hiatlas';

export function initBlind(T) {

// T is three.js plus OrbitControls, passed in by the component
const ROOT = document.getElementById('p-blind');
const DATA = {"rects": {"a0": [0, 0, 256, 21], "b0": [256, 0, 256, 21], "a1": [0, 21, 256, 21], "b1": [256, 21, 256, 21], "a2": [0, 42, 256, 21], "b2": [256, 42, 256, 21], "a3": [0, 63, 256, 21], "b3": [256, 63, 256, 21], "a4": [0, 84, 256, 21], "b4": [256, 84, 256, 21], "a5": [0, 105, 256, 21], "b5": [256, 105, 256, 21], "a6": [0, 126, 256, 21], "b6": [256, 126, 256, 21], "a7": [0, 147, 256, 21], "b7": [256, 147, 256, 21], "a8": [0, 168, 256, 21], "b8": [256, 168, 256, 21], "a9": [0, 189, 256, 21], "b9": [256, 189, 256, 21], "a10": [0, 210, 256, 21], "b10": [256, 210, 256, 21], "a11": [0, 231, 256, 21], "b11": [256, 231, 256, 21], "a12": [0, 252, 256, 21], "b12": [256, 252, 256, 21], "a13": [0, 273, 256, 21], "b13": [256, 273, 256, 21], "a14": [0, 294, 256, 21], "b14": [256, 294, 256, 21], "a15": [0, 315, 256, 21], "b15": [256, 315, 256, 21], "wand": [0, 336, 16, 64], "headrail": [16, 336, 256, 32], "cap": [272, 336, 32, 32], "cord": [304, 336, 8, 32], "headrail_top": [312, 336, 192, 16], "bottomrail": [0, 400, 192, 16], "tassel": [192, 400, 16, 16], "hook": [208, 400, 16, 16]}, "n": 16, "a": ["I love this house and everyone in it.", "Our mornings are bright and unhurried,", "we laugh over coffee by the window", "and nothing ever needs saying out loud.", "You always know exactly what I mean.", "I have never wanted to be anywhere else.", "When the neighbours wave, I wave back.", "When you ask if I'm okay, I am.", "The quiet here is the good kind,", "the kind you sink into like a chair.", "I don't count the days anymore.", "I don't look past the glass.", "Whatever happens, we keep it light.", "Let the street see how well we live.", "Leave the blinds open. We have", "nothing at all to hide."], "b": ["I can't breathe in this house anymore.", "Our mornings drag on in silence,", "we sit apart and stare out the window", "and nothing that matters gets said.", "You never once asked what I meant.", "I have always wanted to be somewhere else.", "When the neighbours wave, I look away.", "When you ask if I'm okay, I lie.", "The quiet here is the heavy kind,", "the kind that fills a room like smoke.", "I count every single day.", "I look past the glass and make plans.", "Whatever happens, we keep it dark.", "Don't let the street see how we live.", "Close the blinds. We have", "everything to hide."]};            // {rects:{name:[x,y,w,h]}, n, a:[lines], b:[lines]}
const R = DATA.rects, NS = DATA.n, AW = 512, AH = 512;
const esc = s => s.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
document.getElementById('blind-ta').innerHTML = DATA.a.map(l=>`<li>${esc(l)}</li>`).join('');
document.getElementById('blind-tb').innerHTML = DATA.b.map(l=>`<li>${esc(l)}</li>`).join('');

// ---------- one texture sheet ----------
// studio-real style: the sheet redrawn sharp at 6x, the lines set in type on each slat
const slat = (side, i)=>(x, r, avg)=>{
  // vinyl slat: a soft band of light along its curved crown, a little grain, and the line printed on it
  const g = x.createLinearGradient(0, r.y, 0, r.y + r.h);
  g.addColorStop(0, 'rgba(0,0,0,.06)'); g.addColorStop(.45, 'rgba(255,255,255,.10)'); g.addColorStop(1, 'rgba(0,0,0,.08)');
  x.fillStyle = g; x.fillRect(r.x, r.y, r.w, r.h); grain(x, r.x, r.y, r.w, r.h, .025);
  const t = (side === 'a' ? DATA.a : DATA.b)[i], size = r.h*.56, cx = r.x + r.w/2, cy = r.y + r.h*.53;
  if (side === 'a'){ text(x, t, cx + r.s*.25, cy + r.s*.3, size, { col: 'rgba(0,0,0,.28)' }); text(x, t, cx, cy, size, { col: '#fbfbfa' }); }
  else text(x, t, cx, cy, size, { col: '#1d1d1d' });
};
const paint = {};
for (let i = 0; i < NS; i++){ paint['a' + i] = slat('a', i); paint['b' + i] = slat('b', i); }
paint.headrail = (x, r)=>{ grain(x, r.x, r.y, r.w, r.h, .03);
  const lx = r.x + 70*r.s, ly = r.y + 9*r.s, lw = 116*r.s, lh = 12*r.s;
  roundRect(x, lx, ly, lw, lh, 1.5*r.s); x.fillStyle = 'rgba(0,0,0,.08)'; x.fill();
  text(x, 'READ BETWEEN THE LINES', lx + lw/2, ly + lh/2 + r.s*.3, 6.2*r.s, { col: '#666', weight: 700, track: r.s*.6 }); };
paint.cap = (x, r)=>{ x.beginPath(); x.arc(r.x + r.w/2, r.y + r.h/2, 3.2*r.s, 0, 7); x.fillStyle = 'rgba(0,0,0,.18)'; x.fill(); };
paint.wand = (x, r)=>{ const g = x.createLinearGradient(r.x, 0, r.x + r.w, 0);
  g.addColorStop(0, 'rgba(255,255,255,.0)'); g.addColorStop(.35, 'rgba(255,255,255,.45)'); g.addColorStop(.6, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(r.x, r.y, r.w, r.h); };
paint.cord = (x, r)=>{ x.strokeStyle = 'rgba(0,0,0,.12)'; x.lineWidth = r.s*.5; for (let y = r.y; y < r.y + r.h; y += r.s*1.6){ x.beginPath(); x.moveTo(r.x, y); x.lineTo(r.x + r.w, y + r.s); x.stroke(); } };
paint.tassel = paint.cord;
const atlas = hiAtlas(T, { src: '/textures/blind-atlas.png', w: AW, h: AH, scale: 6, rects: R, paint });
// name, or '~name' to mirror horizontally / '^name' to flip vertically
function uvr(n){ let fu = false, fv = false;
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
const SNAP = { value: new T.Vector2(160,120) };
function snap(m){ m.onBeforeCompile = sh=>{ sh.uniforms.uSnap = SNAP;
  sh.vertexShader = 'uniform vec2 uSnap;\n' + sh.vertexShader.replace('#include <project_vertex>',
   '#include <project_vertex>\n vec2 sp = gl_Position.xy / gl_Position.w; sp = floor(sp * uSnap + .5) / uSnap; gl_Position.xy = sp * gl_Position.w;'); }; return m; }
const SOLID = snap(new T.MeshLambertMaterial({map:atlas, name:'Atlas'}));
// realistic style: each part gets the physical material its atlas cells stand for
const kindOf = (rects)=>{ const r = [].concat(rects).join(' ');
  return /\b[ab]\d/.test(r) ? 'satin' : /cord|tassel/.test(r) ? 'cord' : /hook|wand/.test(r) ? 'plastic' : 'paint'; };
const part = (geo, rects, m=SOLID)=> new T.Mesh(uv(geo, rects), asReal(T, m, kindOf(rects)));

// ---------- scene ----------
const view = document.getElementById('blind-view');
const renderer = new T.WebGLRenderer({antialias:true, alpha:true, preserveDrawingBuffer:true});
renderer.outputEncoding = T.sRGBEncoding; renderer.setClearColor(new T.Color(0xffffff), 0);
view.prepend(renderer.domElement);
const scene = new T.Scene();
const cam = new T.PerspectiveCamera(30, 1, .1, 200);
scene.add(new T.HemisphereLight(0xffffff, 0xc4c0d0, 1.0));
const sun = new T.DirectionalLight(0xfff4e0, .55); sun.position.set(-5, 8, 14); scene.add(sun);
const rim = new T.DirectionalLight(0xdfe8ff, .2); rim.position.set(8, 4, -10); scene.add(rim);
const model = new T.Group(); model.name = 'ReadBetweenTheLines'; scene.add(model);

// ---------- headrail ----------
const W = 12, D = 1.0, GAP = .86, TOP = 13.4;
const HT = 'headrail_top';
const rail = part(new T.BoxGeometry(W+.3, .7, 1.25), [HT, HT, HT, HT, 'headrail', HT]); rail.position.y = TOP + .62; rail.name = 'Headrail'; model.add(rail);
[-1,1].forEach(s=>{ const c = part(new T.BoxGeometry(.22,.8,1.32), 'cap'); c.position.set(s*(W/2+.26), TOP+.62, 0); model.add(c); });

// ---------- slats: side A printed on top face, side B on the underside ----------
const slats = [];
const BF = i => `b${i}`;   // underside face (orientation set after a test render)
for (let i=0;i<NS;i++){
  const g = new T.BoxGeometry(W, .05, D);
  const s = part(g, [HT, HT, `a${i}`, BF(i), HT, HT]);
  s.name = `Slat${String(i+1).padStart(2,'0')}`; s.position.y = TOP - i*GAP; model.add(s); slats.push(s);
}
// ---------- bottom rail + lift cords ----------
const BOT = TOP - NS*GAP;
const bottom = part(new T.BoxGeometry(W+.1, .22, .9), ['cap','cap','bottomrail','bottomrail','bottomrail','bottomrail']); bottom.position.y = BOT; bottom.name = 'BottomRail'; model.add(bottom);
[-3.6, 3.6].forEach(x=>{
  const h = TOP + .3 - BOT; const c = part(new T.CylinderGeometry(.03,.03,h,3), ['cord','cord','cord']);
  c.position.set(x, BOT + h/2, 0); model.add(c); });

// ladder strings: one down the front edge and one down the back edge of the slats, at each lift cord
const ladders = [];
[-3.6, 3.6].forEach(x=>[1,-1].forEach(side=>{
  const h = TOP + .3 - BOT; const c = part(new T.CylinderGeometry(.018,.018,h,3), ['cord','cord','cord']);
  c.position.set(x, BOT + h/2, side*D/2); c.userData.side = side; c.name = 'LadderString'; model.add(c); ladders.push(c); }));

// ---------- pull cord with tassel (left) and tilt wand (right) ----------
const pull = new T.Group(); pull.name = 'PullCord'; pull.position.set(-W/2+.5, TOP+.3, .66); model.add(pull);
[-.06,.06].forEach(dx=>{ const c = part(new T.CylinderGeometry(.03,.03,8.6,3), ['cord','cord','cord']); c.position.set(dx,-4.3,0); pull.add(c); });
const lock = part(new T.BoxGeometry(.32,.4,.2), 'hook'); lock.position.y = -8.7; pull.add(lock);
const tas = part(new T.CylinderGeometry(.08,.22,.9,5), ['tassel','tassel','tassel']); tas.position.y = -9.35; pull.add(tas);
const wandG = new T.Group(); wandG.name = 'TiltWand'; wandG.position.set(W/2-.5, TOP+.3, .66); model.add(wandG);
const hook = part(new T.BoxGeometry(.16,.4,.16), 'hook'); hook.position.y = -.15; wandG.add(hook);
const wand = part(new T.CylinderGeometry(.075,.075,6.2,6), ['wand','hook','hook']); wand.position.y = -3.45; wandG.add(wand);

// ---------- tilt state ----------
let tilt = 80, target = 80, flip = false;
const deg = Math.PI/180;
function applyTilt(t){ slats.forEach(s=>{ s.rotation.x = t*deg; }); wand.rotation.y = t*deg*2;
  ladders.forEach(c=>{ c.position.z = c.userData.side*(D/2)*Math.cos(t*deg) + .005*c.userData.side; }); }
applyTilt(tilt);
const TS = { x: tilt, v: 0 }, SW = { x: 0, v: 0 };   // tilt spring, and the pull cord's swing

// ---------- camera views + controls ----------
const ctr = new T.OrbitControls(cam, renderer.domElement);
ctr.enableDamping = true; ctr.minDistance = 6; ctr.maxDistance = 70; 
const V = { front:[[0,7.6,33],[0,7.2,0]], hero:[[17,10,27],[0,7,0]], side:[[30,9,6],[0,7,0]], close:[[3,11.6,15.5],[-.5,10.2,0]] };
let tween = null;
function go(k){ const [p,t] = V[k]; tween = {p0:cam.position.clone(), t0:ctr.target.clone(), p:new T.Vector3(...p), t:new T.Vector3(...t), s:performance.now()}; }
cam.position.set(...V.front[0]); ctr.target.set(...V.front[1]);

// ---------- render modes: retro = draw small, then band, dither and grain ----------
let lofi = false, LINES = 400;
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
  SNAP.value.set(lofi ? bw/2 : 8192, lofi ? bh/2 : 8192); post.uniforms.uOn.value = lofi ? 1 : 0;
  renderer.domElement.classList.toggle('px', lofi); cam.aspect = w/h; cam.fov = cam.aspect < 1.3 ? 2*Math.atan(Math.tan(12.5*Math.PI/180)*1.3/cam.aspect)*180/Math.PI : 25; cam.updateProjectionMatrix(); }
function draw(){ if (!lofi){ renderer.render(scene,cam); return; } renderer.setRenderTarget(rt); renderer.render(scene,cam); renderer.setRenderTarget(null); renderer.render(pScene,pCam); }
const ro = new ResizeObserver(size); ro.observe(view);
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

const range = document.getElementById('blind-range');
let last = performance.now();
function loop(now){
  if (ROOT.hidden){ requestAnimationFrame(loop); return; }
  const dt = Math.min(.05, (now-last)/1000); last = now;
  if (tween){ const k = Math.min(1,(now-tween.s)/700), e = k<.5?2*k*k:1-((-2*k+2)**2)/2;
    cam.position.lerpVectors(tween.p0,tween.p,e); ctr.target.lerpVectors(tween.t0,tween.t,e); if(k===1) tween=null; }
  if (flip){ target = 80*Math.sign(Math.sin(now/2600)) ; }
  // the slats have weight: they swing to the new tilt, overshoot a little and settle; the pull cord sways with them
  if (reduce){ if (Math.abs(target - tilt) > .05){ tilt += (target - tilt)*Math.min(1, dt*60); applyTilt(tilt); range.value = Math.round(tilt); } }
  else if (Math.abs(target - TS.x) > .02 || Math.abs(TS.v) > .02){ tilt = spring(TS, target, dt, 55, 9); applyTilt(tilt); range.value = Math.round(tilt); }
  else TS.x = tilt;
  SW.v += -TS.v*.00035;  spring(SW, 0, dt, 9, 1.2); pull.rotation.z = SW.x; pull.rotation.x = SW.x*.4;
  ctr.update(); post.uniforms.uT.value = (now*.001)%10; draw(); requestAnimationFrame(loop);
}
realize(T, renderer, scene, { unit: 3, ground: false });
document.getElementById('blind-load').remove(); size(); requestAnimationFrame(loop);

// ---------- controls ----------
const press = (el,on)=>el.setAttribute('aria-pressed', on);
const tb = [...ROOT.querySelectorAll('[data-t]')], fb = document.getElementById('blind-flip');
const markTilt = v => tb.forEach(b=>press(b, +b.dataset.t === v));
tb.forEach(b=>b.addEventListener('click',()=>{ flip=false; press(fb,false); target = +b.dataset.t; markTilt(target); }));
range.addEventListener('input',()=>{ flip=false; press(fb,false); target = +range.value; markTilt(target); });
fb.addEventListener('click',()=>{ flip = !flip; press(fb, flip); if (flip) markTilt(NaN); });
ROOT.querySelectorAll('[data-v]').forEach(b=>b.addEventListener('click',()=>{
  ROOT.querySelectorAll('[data-v]').forEach(x=>press(x,x===b)); go(b.dataset.v); }));

const sbtn = document.getElementById('blind-spin');
ctr.autoRotateSpeed = 1.4; ctr.autoRotate = !matchMedia('(prefers-reduced-motion: reduce)').matches; sbtn.setAttribute('aria-pressed', ctr.autoRotate);
sbtn.addEventListener('click',()=>{ ctr.autoRotate = !ctr.autoRotate; sbtn.setAttribute('aria-pressed', ctr.autoRotate); });
// back to the default state after every tab change (see RESET_EVENT in useThree), with no easing
window.addEventListener('rtr-reset', ()=>{
  flip = false; press(fb, false); tilt = target = 80; TS.x = 80; TS.v = 0; SW.x = SW.v = 0; pull.rotation.set(0,0,0); applyTilt(80); range.value = 80; markTilt(80);
  if (tween) tween.s = -1e9;
});
window.__blind = { scene, model, cam, ctr, renderer, draw, rt, post, SNAP, V, go, size,
  setSpin:(v)=>{ctr.autoRotate=v;}, setTilt:(t)=>{ tilt = target = t; TS.x = t; TS.v = 0; applyTilt(t); } };

}
