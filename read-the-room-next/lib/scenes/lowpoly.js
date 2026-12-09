// The look shared with the blind: matte surfaces that don't react to the scene's lights. All the
// light and shadow is painted on as coloured pixels, like the blind's texture atlas: a fixed light,
// stepped into a few tones per pixel with a scattered dither at each step, a cool tint in the shade, a warm tint in
// the highlights and a little mottle per pixel.
//
// Every surface is cut into a grid of square "texels" that stay stuck to the model (in its uv space
// where it has a print, or in its own local space otherwise), and each texel takes one flat tone,
// worked out from the surface normal at the texel's centre. So curved parts shade in pixel bands,
// like the rounded slats of the blind, and the bands never crawl as the camera moves.

export function nearest(T, t){
  t.magFilter = T.NearestFilter; t.minFilter = T.NearestFilter; t.generateMipmaps = false; t.encoding = T.sRGBEncoding; return t;
}

// The painted light comes from the upper front left of the model (world space; the models never
// turn, only the camera does). Kept in one place so every model is lit the same way.
const LIGHT = [-.45, .8, .55];

const VERT_PARS = `
varying vec3 vBP; varying vec3 vBN; varying vec3 vBW; varying vec2 vBUv;
`;
const VERT_MAIN = `
  vBP = position; vBUv = uv;
  vBN = normalize(mat3(modelMatrix) * normal);
  vBW = (modelMatrix * vec4(position, 1.)).xyz;
`;
const FRAG_PARS = `
uniform vec3 uBL; uniform vec2 uBTex; uniform float uBCell, uBLv, uBNoise, uBLo, uBHi, uBSeed, uBMid, uBGrad;
varying vec3 vBP; varying vec3 vBN; varying vec3 vBW; varying vec2 vBUv;
float bHash(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7)) + uBSeed*17.13)*43758.5453); }
`;
const FRAG_SHADE = `
  {
    float side = gl_FrontFacing ? 1. : -1.;
    vec2 q; float plane = 0.;
  #ifdef BAKE_UV
    q = vBUv * uBTex;
  #else
    // pick the local axis plane the face looks along, so flat faces get square pixels
    vec3 fn = abs(cross(dFdx(vBP), dFdy(vBP)));
    if (fn.x >= fn.y && fn.x >= fn.z){ q = vBP.zy; plane = 1.; }
    else if (fn.y >= fn.z){ q = vBP.xz; plane = 2.; }
    else { q = vBP.xy; plane = 3.; }
    q /= uBCell;
  #endif
    vec2 cell = floor(q), d = cell + .5 - q;
    // the normal at the texel's centre: step from here to the centre along the screen derivatives
    vec2 qx = dFdx(q), qy = dFdy(q); float det = qx.x*qy.y - qx.y*qy.x;
    vec2 ab = abs(det) > 1e-10 ? vec2(d.x*qy.y - d.y*qy.x, qx.x*d.y - qx.y*d.x)/det : vec2(0.);
    ab = clamp(ab, -96., 96.);
    vec3 nc = normalize(vBN + dFdx(vBN)*ab.x + dFdy(vBN)*ab.y) * side;
    // soft wrap-around light, never black, plus a painted top-to-bottom falloff so flat faces get a gradient
    vec3 wc = vBW + dFdx(vBW)*ab.x + dFdy(vBW)*ab.y;                    // the texel centre, in world space
    float s = clamp(dot(nc, normalize(uBL))*.6 + .45 + (wc.y - uBMid)*uBGrad, 0., 1.);
    // step into tones; near a step the texels scatter between the two tones (a random, not regular, dither)
    float r = bHash(cell + plane*31.7), r2 = bHash(cell.yx*1.37 + plane*7.1 + 3.3);
    float lv = clamp(floor(s*(uBLv - 1.) + .5 + (r - .5)*.5), 0., uBLv - 1.)/(uBLv - 1.);
    float f = mix(uBLo, uBHi, lv) + (r2 - .5)*uBNoise;
    vec3 tint = mix(vec3(.9, .92, 1.), vec3(1., .985, .955), lv);       // cool shade, warm light
    reflectedLight.indirectDiffuse *= pow(max(f*tint, vec3(0.)), vec3(2.2));
  }
`;

// A matte material with the light painted on in pixels.
//   color / map: the surface colour and an optional pixel print (sampled with nearest filtering)
//   tex: [w, h] lays the pixel grid over the uvs at that resolution (use the print's size);
//        otherwise cell sets the pixel size in the mesh's own units
//   levels, noise, lo, hi: how many tones, how much mottle, the darkest and brightest multiplier
//   mid, grad: a painted falloff, brighter above world height mid by grad per unit
export function pixelMat(T, { color = 0xffffff, map = null, tex = null, cell = .25, levels = 12, noise = .03,
  lo = .45, hi = .98, mid = 0, grad = 0, seed = 0, ...rest } = {}){
  const m = new T.MeshBasicMaterial({ color, map, ...rest });
  const U = {
    uBL: { value: new T.Vector3(...LIGHT).normalize() }, uBTex: { value: new T.Vector2(...(tex || [1, 1])) },
    uBCell: { value: cell }, uBLv: { value: levels }, uBNoise: { value: noise }, uBLo: { value: lo }, uBHi: { value: hi }, uBSeed: { value: seed },
    uBMid: { value: mid }, uBGrad: { value: grad },
  };
  m.userData.bake = U;
  m.onBeforeCompile = (sh)=>{
    Object.assign(sh.uniforms, U);
    if (tex) sh.defines = { ...(sh.defines || {}), BAKE_UV: '' };
    sh.vertexShader = VERT_PARS + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n' + VERT_MAIN);
    sh.fragmentShader = FRAG_PARS + sh.fragmentShader.replace('#include <aomap_fragment>', '#include <aomap_fragment>\n' + FRAG_SHADE);
  };
  m.customProgramCacheKey = ()=>'bake' + (tex ? 'uv' : 'obj');
  return m;
}

// shorthand used by the models: a solid colour; opts is the pixel size, or an object of pixelMat options
export const matte = (T, color, opts = .25, extra = {})=>pixelMat(T, { color, ...(typeof opts === 'number' ? { cell: opts } : opts), ...extra });
