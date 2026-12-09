// The look shared with the blind and the switch: soft hemisphere light with a weak warm key and a
// cool rim, matte Lambert surfaces with flat faces, and small pixelated textures with a little
// painted grain and shading baked in, so each face reads like the blind's and the switch's atlas.

// the blind's and switch's light rig
export function lowpolyLights(T, scene, { hemi = .8, sun = .45, rim = .2 } = {}){
  const h = new T.HemisphereLight(0xffffff, 0xbdb9c9, hemi); scene.add(h);
  const s = new T.DirectionalLight(0xfff4e0, sun); s.position.set(-6, 9, 12); scene.add(s);
  const r = new T.DirectionalLight(0xdfe8ff, rim); r.position.set(8, 4, -10); scene.add(r);
  return { hemi: h, sun: s, rim: r };
}

export function nearest(T, t){
  t.magFilter = T.NearestFilter; t.minFilter = T.NearestFilter; t.generateMipmaps = false; t.encoding = T.sRGBEncoding; return t;
}

// a tiny tiling swatch: the base colour and per-texel grain (shade adds a top-lit gradient, for faces that show it once)
let seed = 3;
const rnd = ()=>{ seed = (seed*16807) % 2147483647; return (seed - 1)/2147483646; };
export function swatch(T, hex, { px = 16, grain = .012, shade = 0, repeat = 1 } = {}){
  const c = document.createElement('canvas'); c.width = c.height = px;
  const x = c.getContext('2d'), col = new T.Color(hex), d = x.createImageData(px, px), a = d.data;
  const base = [col.r*255, col.g*255, col.b*255];   // three r147 keeps hex colours as sRGB
  for (let j = 0; j < px; j++) for (let i = 0; i < px; i++){
    const k = 1 + shade*(.5 - j/(px - 1)) + (rnd() - .5)*grain*2, o = (j*px + i)*4;
    a[o] = Math.min(255, base[0]*k); a[o + 1] = Math.min(255, base[1]*k); a[o + 2] = Math.min(255, base[2]*k); a[o + 3] = 255; }
  x.putImageData(d, 0, 0);
  const t = nearest(T, new T.CanvasTexture(c)); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(repeat, repeat); return t;
}

// a matte, flat-faced material over a grain swatch
export function matte(T, hex, opts = {}, extra = {}){
  return new T.MeshLambertMaterial({ map: swatch(T, hex, opts), flatShading: true, ...extra });
}
