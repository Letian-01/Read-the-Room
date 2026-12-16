import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { SHADOW_SIZE } from './lowmem';
// The studio-real material layer. Every model keeps its geometry, colours and prints; only the
// surfaces change: physically based materials (MeshPhysicalMaterial) lit by real
// lights and a studio environment, so metal and glass reflect, paint and plastic catch highlights,
// cotton has a sheen, and every part casts and receives soft shadows.
//
// Each material is given a "kind" (cotton, paint, metal, glass, ...). The kind sets the physical
// values and a fine procedural surface (weave, paper fibre, orange peel, brushing, wood grain...)
// that is computed in the shader in the mesh's own space, as a bump on the normal plus a little
// variation of colour and roughness. Its size is set in inches, so it reads at the same real
// scale on every model (realize() is told how many inches one scene unit is).

// pattern ids
const NONE = 0, WEAVE = 1, FIBRE = 2, PEEL = 3, BRUSHED = 4, FINE = 5, WOOD = 6, FUR = 7;

// scale: the pattern's cell size, in inches; amp: bump height, in inches;
// tint: colour variation; rough: roughness variation; env: reflection strength
export const KINDS = {
  cotton:  { roughness: .9,  sheen: 1, sheenRoughness: .5, sheenTint: .9, pat: WEAVE, scale: .028, amp: .006, tint: .05, rough: .12, env: .7 },
  silk:    { roughness: .38, sheen: .8, sheenRoughness: .3, sheenTint: 1, pat: WEAVE, scale: .012, amp: .002, tint: .02, rough: .08, env: .8 },
  nylon:   { roughness: .55, sheen: .6, sheenRoughness: .35, sheenTint: 1, pat: WEAVE, scale: .02, amp: .003, tint: .03, rough: .1, env: .9 },
  fur:     { roughness: 1,   sheen: 1, sheenRoughness: .8, sheenTint: .8, pat: FUR, scale: .05, amp: .02, tint: .1, rough: 0, env: .5 },
  cord:    { roughness: .85, sheen: .6, sheenRoughness: .6, sheenTint: .8, pat: FIBRE, scale: .02, amp: .004, tint: .06, rough: .1, env: .6 },
  board:   { roughness: .88, pat: FIBRE, scale: .05, amp: .006, tint: .06, rough: .12, env: .6 },
  vinyl:   { roughness: .55, pat: FINE, scale: .03, amp: .002, tint: .03, rough: .12, env: .8 },
  paper:   { roughness: .78, pat: FIBRE, scale: .03, amp: .002, tint: .03, rough: .1, env: .7 },
  roadpaint:{ roughness: .6, pat: FINE, scale: .02, amp: .006, tint: .05, rough: .25, env: .8 },
  paint:   { roughness: .42, clearcoat: .2, clearcoatRoughness: .25, pat: PEEL, scale: .09, amp: .0025, tint: .015, rough: .12, env: 1 },
  enamel:  { roughness: .35, clearcoat: .25, clearcoatRoughness: .15, pat: PEEL, scale: .08, amp: .002, tint: .01, rough: .06, env: 1 },
  satin:   { roughness: .42, clearcoat: .2, clearcoatRoughness: .3, pat: PEEL, scale: .1, amp: .0015, tint: .01, rough: .08, env: .9 },
  metal:   { roughness: .28, metalness: 1, pat: BRUSHED, scale: .03, amp: .0015, tint: .03, rough: .15, env: 1.2 },
  darkmetal:{ roughness: .4, metalness: .6, pat: BRUSHED, scale: .03, amp: .0015, tint: .02, rough: .12, env: 1 },
  foil:    { roughness: .1, metalness: 1, clearcoat: .4, clearcoatRoughness: .06, pat: FINE, scale: .09, amp: .004, tint: .05, rough: .25, env: 1.9 },
  // foil whose look comes from a photo (its map): the photo already holds the shine, so less mirror
  photofoil:{ roughness: .3, metalness: .55, clearcoat: .25, clearcoatRoughness: .1, pat: FINE, scale: .04, amp: .0008, tint: 0, rough: .08, env: 1.1 },
  // the same foil with roughness (g) and metalness (b) maps, for silver foil stamping on it: full metal here, scaled down by the map
  stampfoil:{ roughness: .3, metalness: 1, clearcoat: .25, clearcoatRoughness: .1, pat: FINE, scale: .04, amp: .0008, tint: 0, rough: .08, env: 1.1 },
  foilink: { roughness: .2, metalness: .95, clearcoat: .3, clearcoatRoughness: .12, pat: FINE, scale: .09, amp: .0035, tint: .02, rough: .1, env: 1.5 },
  coin:    { roughness: .22, metalness: 1, pat: FINE, scale: .01, amp: .001, tint: .04, rough: .15, env: 1.3 },
  graphite:{ roughness: .45, metalness: .4, pat: FINE, scale: .01, amp: .002, tint: .05, rough: .1, env: .9 },
  plastic: { roughness: .3, clearcoat: .1, clearcoatRoughness: .3, pat: FINE, scale: .04, amp: .0008, tint: .01, rough: .08, env: 1 },
  rubber:  { roughness: .8, pat: FINE, scale: .02, amp: .003, tint: .04, rough: .1, env: .5 },
  foam:    { roughness: .95, pat: FUR, scale: .02, amp: .01, tint: .08, rough: 0, env: .4 },
  wood:    { roughness: .62, pat: WOOD, scale: .5, amp: .002, tint: .16, rough: .12, env: .7 },
  food:    { roughness: .3, clearcoat: .6, clearcoatRoughness: .15, pat: FINE, scale: .05, amp: .004, tint: .1, rough: .1, env: 1 },
  ceramic: { roughness: .16, clearcoat: .9, clearcoatRoughness: .06, pat: FINE, scale: .05, amp: .0005, tint: .008, rough: .04, env: 1.1 },
  clay:    { roughness: .7, pat: FINE, scale: .06, amp: .003, tint: .04, rough: .1, env: .45 },
  glass:   { roughness: .04, glass: .15, ior: 1.5, env: 1.4, pat: NONE },
  clearplastic: { roughness: .1, glass: .2, ior: 1.49, env: .8, pat: FINE, scale: .2, amp: .0004, tint: 0, rough: .05 },
  frosted: { roughness: .42, glass: .45, ior: 1.49, env: .7, pat: FINE, scale: .01, amp: .0008, tint: 0, rough: .1 },
  liquid:  { roughness: .02, glass: .45, ior: 1.33, env: .8, pat: NONE },
};

const NOISE = `
float rH3(vec3 p){ p = fract(p*.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y)*p.z); }
float rN3(vec3 p){ vec3 i = floor(p), f = fract(p); f = f*f*(3. - 2.*f);
  return mix(mix(mix(rH3(i), rH3(i + vec3(1,0,0)), f.x), mix(rH3(i + vec3(0,1,0)), rH3(i + vec3(1,1,0)), f.x), f.y),
             mix(mix(rH3(i + vec3(0,0,1)), rH3(i + vec3(1,0,1)), f.x), mix(rH3(i + vec3(0,1,1)), rH3(i + vec3(1,1,1)), f.x), f.y), f.z); }
float rFbm(vec3 p){ return .5*rN3(p) + .25*rN3(p*2.03 + 1.7) + .15*rN3(p*4.01 + 3.1) + .1*rN3(p*8.1 + 5.3); }
`;

const FRAG_PARS = `
uniform float uRScale, uRAmp, uRTint, uRRough, uRDiff;
varying vec3 vRP;
${NOISE}
// plain weave: threads over and under on a square grid, laid on the plane the face looks along
float rWeave(vec3 p){
  vec3 fn = abs(cross(dFdx(vRP), dFdy(vRP)));
  vec2 q = fn.x >= fn.y && fn.x >= fn.z ? p.zy : fn.y >= fn.z ? p.xz : p.xy;
  vec2 c = floor(q), f = fract(q);
  float a = sin(f.x*3.14159), b = sin(f.y*3.14159);
  float h = mod(c.x + c.y, 2.) > .5 ? b*(.7 + .3*a) : a*(.7 + .3*b);
  return h*.85 + .15*rN3(p*3.7);
}
float rHeight(vec3 p){
#if R_PAT == 1
  return rWeave(p);
#elif R_PAT == 2
  return rFbm(p) + .35*rN3(p*vec3(9., 1.3, 1.3));
#elif R_PAT == 3
  return rFbm(p);
#elif R_PAT == 4
  return rN3(vec3(p.x*24., p.y*.6, p.z*24.))*.7 + rN3(p*2.)*.3;
#elif R_PAT == 5
  return rN3(p)*.7 + rN3(p*2.7)*.3;
#elif R_PAT == 6
  float r = length(p.xz)*14. + rFbm(p*vec3(1., .15, 1.))*3.;
  return smoothstep(.2, .8, abs(fract(r) - .5)*2.)*.7 + rN3(p*vec3(20., 1., 20.))*.3;
#elif R_PAT == 7
  return rN3(p)*.55 + rN3(p*2.9)*.45;
#else
  return .5;
#endif
}
`;

function realShader(sh, U, glass){
  // glass: how much of the body colour shows (clear glass has almost none; the rest is reflection)
  Object.assign(sh.uniforms, U);
  sh.vertexShader = 'varying vec3 vRP;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vRP = transformed;');
  sh.fragmentShader = FRAG_PARS + sh.fragmentShader
    .replace('#include <color_fragment>', `#include <color_fragment>
      vec3 rP = vRP / uRScale;
      float rHt = rHeight(rP);
      diffuseColor.rgb *= 1. + (rHt - .5)*uRTint;`)
    .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
      roughnessFactor = clamp(roughnessFactor + (rHt - .5)*uRRough, .02, 1.);`)
    .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
      {
        // a bump from the procedural height; faded out where the pattern gets smaller than a pixel
        float rFw = length(fwidth(rP));
        float rFade = 1. - smoothstep(.35, 1.2, rFw);
        vec2 dH = vec2(dFdx(rHt), dFdy(rHt)) * uRAmp * rFade;
        vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
        vec3 r1 = cross(sy, normal), r2 = cross(normal, sx);
        float det = dot(sx, r1) * faceDirection;
        vec3 g = sign(det) * (dH.x*r1 + dH.y*r2);
        normal = normalize(abs(det)*normal - g);
      }`)
    // the studio environment lights the diffuse colour only a little (the lamps do that); it mostly shows as reflections
    .replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n iblIrradiance *= uRDiff;');
  if (glass){
    // see-through: the body colour fades with the opacity, the reflections stay at full strength
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <output_fragment>', `#include <output_fragment>
        float rA = diffuseColor.a * ${glass.toFixed(3)}, rS = max(max(totalSpecular.r, totalSpecular.g), totalSpecular.b);
        float rOut = clamp(rA + rS, 1e-4, 1.);
        // straight (not premultiplied) colour here; it is premultiplied after the sRGB encoding
        gl_FragColor = vec4((totalDiffuse*rA + totalSpecular)/rOut, rOut);`);
  }
}

// a physical material of the given kind; opts take the usual material options (color, map, side,
// transparent, opacity, alphaMap, alphaTest, vertexColors, depthWrite, name). Unknown keys are dropped.
const PASS = ['color', 'map', 'side', 'transparent', 'opacity', 'alphaMap', 'alphaTest', 'vertexColors', 'depthWrite', 'name', 'emissive', 'emissiveMap', 'emissiveIntensity', 'bumpMap', 'bumpScale', 'roughnessMap', 'metalnessMap'];
export function realMat(T, kind, opts = {}){
  const K = KINDS[kind] || KINDS.plastic;
  const o = {}; for (const k of PASS) if (opts[k] !== undefined) o[k] = opts[k];
  const m = new T.MeshPhysicalMaterial({
    roughness: K.roughness ?? .5, metalness: K.metalness ?? 0,
    clearcoat: K.clearcoat ?? 0, clearcoatRoughness: K.clearcoatRoughness ?? 0,
    sheen: K.sheen ?? 0, sheenRoughness: K.sheenRoughness ?? 1, ior: K.ior ?? 1.5,
    ...o,
  });
  if (K.sheen) m.sheenColor.copy(m.color).lerp(new T.Color(1, 1, 1), 1 - (K.sheenTint ?? 1)).multiplyScalar(.9);
  if (K.glass){
    m.transparent = true; m.premultipliedAlpha = true; m.depthWrite = false;
    if (opts.opacity === undefined) m.opacity = .18;
    m.specularIntensity = 1;
  }
  if (m.map) smooth(T, m.map);
  if (m.alphaMap) smooth(T, m.alphaMap, false);
  const U = { uRScale: { value: K.scale || 1 }, uRAmp: { value: K.amp || 0 }, uRTint: { value: K.tint || 0 }, uRRough: { value: K.rough || 0 }, uRDiff: { value: .5 } };
  m.userData.real = { kind, K, U, env: K.env ?? 1 };
  m.envMapIntensity = K.env ?? 1;
  m.defines = { ...(m.defines || {}), R_PAT: K.pat || 0 };
  m.onBeforeCompile = (sh)=>realShader(sh, U, K.glass || 0);
  m.customProgramCacheKey = ()=>'real' + (K.pat || 0) + (K.glass ? 'g' + K.glass : '');
  return m;
}

// turn an existing (Lambert or Basic) material into a physical one of this kind, keeping its colour and maps
const fromCache = new Map();
export function asReal(T, base, kind){
  const key = base.uuid + kind;
  if (!fromCache.has(key)){
    const o = {}; for (const k of PASS) if (base[k] !== undefined && base[k] !== null) o[k] = base[k];
    o.color = base.color.clone(); o.name = (base.name || '') + ':' + kind;
    fromCache.set(key, realMat(T, kind, o));
  }
  return fromCache.get(key);
}

// textures: smooth filtering, mipmaps and anisotropy instead of hard pixels
export function smooth(T, t, srgb = true){
  // texture atlases skip mipmaps, so neighbouring cells never bleed into each other
  const mip = !t.userData?.atlas;
  t.magFilter = T.LinearFilter; t.minFilter = mip ? T.LinearMipmapLinearFilter : T.LinearFilter; t.generateMipmaps = mip; t.anisotropy = mip ? 8 : 1;
  if (srgb) t.encoding = T.sRGBEncoding;
  return t;
}

// ---------- a small spring-damper, for parts that should move with weight ----------
// s = { x, v }; pulled toward goal with stiffness k and damping c (per second), stepped at dt
export function spring(s, goal, dt, k = 120, c = 14){
  const n = Math.max(1, Math.ceil(dt/.008)), h = dt/n;
  for (let i = 0; i < n; i++){ const a = (goal - s.x)*k - s.v*c; s.v += a*h; s.x += s.v*h; }
  return s.x;
}

// ---------- a soft photo studio to reflect: a graded sweep, and three softboxes ----------
function studio(T){
  const s = new T.Scene();
  const g = new T.SphereGeometry(10, 32, 16), p = g.attributes.position, col = [];
  for (let i = 0; i < p.count; i++){ const y = p.getY(i)/10;
    const v = y > 0 ? .5 + .35*y : .5 - .38*Math.min(1, -y*1.6);       // bright ceiling, darker floor
    col.push(v*1.02, v, v*.97); }
  g.setAttribute('color', new T.Float32BufferAttribute(col, 3));
  s.add(new T.Mesh(g, new T.MeshBasicMaterial({ side: T.BackSide, vertexColors: true })));
  const box = (w, h, k, pos)=>{ const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ side: T.DoubleSide }));
    m.material.color.setScalar(k); m.position.set(...pos); m.lookAt(0, 0, 0); s.add(m); };
  box(5, 3.5, 2.2, [-5.5, 5.5, 5]);      // key, upper front left (where the sun is)
  box(3, 6, 1.1, [7, 2, -3]);            // rim strip, behind right
  box(6, 2, 1.4, [0, 8.5, -1]);          // overhead
  return s;
}

// the studio's reflections, prefiltered for this renderer (made again after a lost context comes back)
export function studioEnv(T, renderer){
  const pm = new T.PMREMGenerator(renderer);
  const env = pm.fromScene(studio(T), .02).texture; pm.dispose(); return env;
}

// ---------- the stage: lights, studio reflections and soft shadows ----------
//   unit:   inches per scene unit, so the surface patterns keep their real size
//   ground: world height of a floor that only shows the shadows (false for none)
//   wall:   world z of a wall behind the model that only shows the shadows
//   lights: scale for lights the scene already has (null: add a studio rig)
//   key:    direction of the key light, if the stage adds it
export function realize(T, renderer, scene, { unit = 1, ground = 0, wall = null, lights = .9, key = [-.45, .8, .55], shadow = .22, env = 1, fill = .3 } = {}){
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = T.PCFSoftShadowMap;
  // no tone mapping, so the models keep their exact colours
  scene.environment = studioEnv(T, renderer);

  // the model's size, from every mesh in the scene
  const box = new T.Box3(); scene.updateMatrixWorld(true);
  scene.traverse(o=>{ if (o.isMesh && o.visible) box.expandByObject(o); });
  const c = box.getCenter(new T.Vector3()), r = box.getSize(new T.Vector3()).length()/2 || 10;

  let sun = null; const found = [];
  scene.traverse(o=>{ if (o.isLight) found.push(o); });
  if (found.length){
    found.forEach(l=>{ l.userData.base = l.intensity; l.intensity *= lights; });
    sun = found.find(l=>l.isDirectionalLight);
  } else {
    scene.add(new T.HemisphereLight(0xffffff, 0xb9b4c8, .3));
    sun = new T.DirectionalLight(0xfff4e0, .55); scene.add(sun);
    const rim = new T.DirectionalLight(0xdfe8ff, .2); rim.position.copy(c).add(new T.Vector3(.6, .35, -.7).multiplyScalar(r*3)); scene.add(rim);
    sun.position.copy(c).add(new T.Vector3(...key).normalize().multiplyScalar(r*3));
  }
  if (sun){
    sun.castShadow = true; sun.target.position.copy(c); scene.add(sun.target);
    const dir = sun.position.clone().sub(c).normalize(); sun.position.copy(c).addScaledVector(dir, r*3);
    const sc = sun.shadow.camera; sc.left = sc.bottom = -r*1.15; sc.right = sc.top = r*1.15; sc.near = r*.5; sc.far = r*6; sc.updateProjectionMatrix();
    sun.shadow.mapSize.set(SHADOW_SIZE, SHADOW_SIZE); sun.shadow.bias = -.0004; sun.shadow.normalBias = r*.004; sun.shadow.radius = 4;
  }

  const mats = new Set();
  scene.traverse(o=>{
    if (!o.isMesh) return;
    const list = Array.isArray(o.material) ? o.material : [o.material];
    const real = list.filter(m=>m.userData?.real);
    real.forEach(m=>mats.add(m));
    const clear = list.every(m=>m.transparent && (m.userData?.real?.K.glass || m.opacity < .6));
    o.castShadow = !clear && !o.userData.noShadow; o.receiveShadow = true;
  });
  // keep the patterns at their real size: inches -> scene units
  const fit = ()=>mats.forEach(m=>{ const { U, K } = m.userData.real; U.uRScale.value = (K.scale || 1)/unit; U.uRAmp.value = (K.amp || 0)/unit; U.uRDiff.value = fill; });
  fit();
  const setEnv = (k)=>mats.forEach(m=>{ m.envMapIntensity = m.userData.real.env * env * k; });
  setEnv(1);

  const catcher = (geo)=>{ const m = new T.Mesh(geo, new T.ShadowMaterial({ opacity: shadow, depthWrite: false })); m.receiveShadow = true; m.renderOrder = -1; m.name = 'ShadowCatcher'; scene.add(m); return m; };
  if (ground !== false && ground !== null){ const g = catcher(new T.PlaneGeometry(r*2.2, r*2.2)); g.rotation.x = -Math.PI/2; g.position.set(c.x, ground - .002*r, c.z); }
  if (wall !== null){ const w = catcher(new T.PlaneGeometry(r*2.2, r*2.2)); w.position.set(c.x, c.y, wall); }

  return {
    sun,
    // add materials made after the stage was set
    adopt(m){ if (m.userData?.real){ mats.add(m); fit(); setEnv(1); } },
    // dim or restore the studio reflections (e.g. a room with the lights off)
    setEnv,
  };
}

// ---------- smooth, high-detail geometry ----------
// smooth normals across shallow angles, sharp edges kept (geometry must be non-indexed)
export function creased(geo, angle = Math.PI/5){
  if (geo.index) return geo;
  const n = toCreasedNormals(geo, angle).getAttribute('normal'); geo.setAttribute('normal', n); return geo;
}
// The scenes were modelled low-poly (few sides on every round part). In the studio-real models every
// curved primitive gets enough segments to read as a smooth, manufactured surface, whatever count
// the scene asks for. Boxes and planes are left as they are.
export function hiPoly(T){
  const at = (v, min)=>Math.max(v ?? 0, min);
  class Cylinder extends T.CylinderGeometry { constructor(rt = 1, rb = 1, h = 1, rs = 8, hs = 1, open = false, ts = 0, tl = Math.PI*2){ super(rt, rb, h, at(rs, 48), hs, open, ts, tl); } }
  class Cone extends T.ConeGeometry { constructor(r = 1, h = 1, rs = 8, hs = 1, open = false, ts = 0, tl = Math.PI*2){ super(r, h, at(rs, 48), hs, open, ts, tl); } }
  class Sphere extends T.SphereGeometry { constructor(r = 1, ws = 32, hs = 16, ...rest){ super(r, at(ws, 48), at(hs, 32), ...rest); } }
  class Lathe extends T.LatheGeometry { constructor(pts, seg = 12, ...rest){ super(pts, at(seg, 96), ...rest); } }
  class Tube extends T.TubeGeometry { constructor(path, ts = 64, r = 1, rs = 8, closed = false){ super(path, at(ts, 96), r, at(rs, 32), closed); } }
  class Circle extends T.CircleGeometry { constructor(r = 1, seg = 8, ...rest){ super(r, at(seg, 64), ...rest); } }
  class Octahedron extends T.OctahedronGeometry { constructor(r = 1, detail = 0){ super(r, at(detail, 5)); } }
  class Shape extends T.ShapeGeometry { constructor(shapes, cs = 12){ super(shapes, at(cs, 16)); } }
  class Extrude extends T.ExtrudeGeometry { constructor(shapes, o = {}){ super(shapes, { ...o, curveSegments: at(o.curveSegments ?? 12, 16), bevelSegments: o.bevelEnabled ? at(o.bevelSegments ?? 3, 5) : o.bevelSegments }); creased(this); } }
  return { ...T, CylinderGeometry: Cylinder, ConeGeometry: Cone, SphereGeometry: Sphere, LatheGeometry: Lathe, TubeGeometry: Tube,
    CircleGeometry: Circle, OctahedronGeometry: Octahedron, ShapeGeometry: Shape, ExtrudeGeometry: Extrude };
}
