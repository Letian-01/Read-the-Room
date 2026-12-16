// Faceted style: the small pixel-art texture sheets are redrawn sharp at high resolution.
// Same sheet layout (so every model's UVs still fit), scaled up; each cell is refilled with the
// average colour of the original cell (so the colours stay the same), and the cells with text or
// graphics are redrawn as clean vector drawings at full resolution.
// linear filtering with mipmaps, so the print stays clean at any distance
function smooth(T, t){
  t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true;
  t.anisotropy = 8; t.encoding = T.sRGBEncoding; return t;
}

import { LOWMEM, MAX_TEXTURE } from './lowmem';

export const FONT = '"RTR Myriad", "Myriad Pro", "Helvetica Neue", Helvetica, Arial, sans-serif';
let fontReady = null;
export function loadFont(){
  if (!fontReady) fontReady = new FontFace('RTR Myriad', 'url(/fonts/MyriadPro-Regular.otf)').load()
    .then(f=>{ document.fonts.add(f); }).catch(()=>{});
  return fontReady;
}

// fine grain for flat cells, so nothing reads as a flat computer fill
export function grain(x, X, Y, W, H, amt = .035, dots = 1){
  const n = Math.floor(W*H/(18/dots));
  for (let i = 0; i < n; i++){
    const v = Math.random() < .5 ? 0 : 255, a = Math.random()*amt;
    x.fillStyle = `rgba(${v},${v},${v},${a})`; x.fillRect(X + Math.random()*W, Y + Math.random()*H, 1 + Math.random()*1.5, 1 + Math.random()*1.5);
  }
}

//   src: the original sheet; w, h: its size; scale: how much larger to draw it
//   rects: { name: [x, y, w, h] } in original pixels
//   paint: { name: (x, r, avg) } draws a cell; r = { x, y, w, h, s } in canvas pixels (s = scale),
//          avg = the original cell's average colour, as 'rgba(...)'
// Cells without a painter are filled with their average colour plus a fine grain.
//   keep: cells drawn from the original pixels, scaled up (where a model reads single texels)
//   flat: no grain at all (clean flat colour)
export function hiAtlas(T, { src, w, h, scale, rects, paint = {}, noGrain = [], keep = [], twoTone = {}, flat = false }){
  // twoTone: { name: level } redraws a cell's texels as just two flat colours: the bright ones (over level, 0..1)
  //   as the paint colour, the rest as the cell's dark colour
  let od = null;
  // on phones, no bigger than the largest texture they get (see lowmem.js)
  if (LOWMEM) scale = Math.max(1, Math.min(scale, Math.floor(MAX_TEXTURE/Math.max(w, h))));
  const c = document.createElement('canvas'); c.width = w*scale; c.height = h*scale;
  const tex = smooth(T, new T.CanvasTexture(c));
  const img = new Image(); img.src = src;
  let avg = {};
  const draw = ()=>{
    if (!img.complete || !img.naturalWidth) return;
    const x = c.getContext('2d');
    if (!Object.keys(avg).length){
      const o = document.createElement('canvas'); o.width = w; o.height = h; const ox = o.getContext('2d', { willReadFrequently: true });
      ox.drawImage(img, 0, 0); od = ox.getImageData(0, 0, w, h).data;
      for (const [n, [rx, ry, rw, rh]] of Object.entries(rects)){
        // the cell's inner part, so its painted edges don't skew the colour
        const ix = rx + Math.floor(rw*.15), iy = ry + Math.floor(rh*.15), iw = Math.max(1, Math.ceil(rw*.7)), ih = Math.max(1, Math.ceil(rh*.7));
        const d = ox.getImageData(ix, iy, iw, ih).data; let r = 0, g = 0, b = 0, a = 0, k = 0;
        for (let i = 0; i < d.length; i += 4){ const al = d[i+3]; r += d[i]*al; g += d[i+1]*al; b += d[i+2]*al; a += al; k++; }
        avg[n] = a ? `rgba(${Math.round(r/a)},${Math.round(g/a)},${Math.round(b/a)},${(a/k/255).toFixed(3)})` : 'rgba(0,0,0,0)';
      }
    }
    x.clearRect(0, 0, c.width, c.height);
    for (const [n, [rx, ry, rw, rh]] of Object.entries(rects)){
      // bleed each cell one original pixel outward, so filtering never picks up the gap between cells
      const r = { x: rx*scale, y: ry*scale, w: rw*scale, h: rh*scale, s: scale };
      x.save(); x.beginPath(); x.rect(r.x - scale*.5, r.y - scale*.5, r.w + scale, r.h + scale); x.clip();
      if (n in twoTone){
        const tt = typeof twoTone[n] === 'number' ? { level: twoTone[n] } : twoTone[n];   // { level, base: true } fills only the dark colour
        const lv = tt.level*255, hi = [0, 0, 0, 0], lo = [0, 0, 0, 0];
        for (let j = ry; j < ry + rh; j++) for (let i = rx; i < rx + rw; i++){ const k = (j*w + i)*4, t = (od[k] + od[k+1] + od[k+2])/3 > lv ? hi : lo;
          t[0] += od[k]; t[1] += od[k+1]; t[2] += od[k+2]; t[3]++; }
        const col = (t)=>`rgb(${t[0]/t[3]|0},${t[1]/t[3]|0},${t[2]/t[3]|0})`;
        x.fillStyle = col(lo); x.fillRect(r.x - scale*.5, r.y - scale*.5, r.w + scale, r.h + scale);
        if (hi[3] && !tt.base){ x.fillStyle = col(hi);
          for (let j = ry; j < ry + rh; j++) for (let i = rx; i < rx + rw; i++){ const k = (j*w + i)*4; if ((od[k] + od[k+1] + od[k+2])/3 > lv) x.fillRect(r.x + (i - rx)*scale, r.y + (j - ry)*scale, scale, scale); } }
      }
      else if (keep.includes(n)){ x.imageSmoothingEnabled = false; x.drawImage(img, rx - .5, ry - .5, rw + 1, rh + 1, r.x - scale*.5, r.y - scale*.5, r.w + scale, r.h + scale); x.imageSmoothingEnabled = true; }
      else { x.fillStyle = avg[n]; x.fillRect(r.x - scale*.5, r.y - scale*.5, r.w + scale, r.h + scale); }
      if (paint[n]) paint[n](x, r, avg[n]);
      else if (!flat && !keep.includes(n) && !(n in twoTone) && !noGrain.includes(n) && !avg[n].endsWith(',0.000)')) grain(x, r.x, r.y, r.w, r.h);
      x.restore();
    }
    tex.needsUpdate = true;
  };
  img.onload = draw;
  loadFont().then(draw);
  tex.redraw = draw;
  return tex;
}

// text helper: size and position in canvas pixels
export function text(x, s, X, Y, size, { col = '#222', weight = 400, align = 'center', base = 'middle', font = FONT, track = 0 } = {}){
  x.font = `${weight} ${size}px ${font}`; x.fillStyle = col; x.textAlign = align; x.textBaseline = base;
  if (track && 'letterSpacing' in x) x.letterSpacing = track + 'px';
  x.fillText(s, X, Y);
  if (track && 'letterSpacing' in x) x.letterSpacing = '0px';
}

export function roundRect(x, X, Y, W, H, R){
  x.beginPath(); x.moveTo(X + R, Y); x.arcTo(X + W, Y, X + W, Y + H, R); x.arcTo(X + W, Y + H, X, Y + H, R);
  x.arcTo(X, Y + H, X, Y, R); x.arcTo(X, Y, X + W, Y, R); x.closePath();
}
