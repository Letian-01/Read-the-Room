// Studio-real style: the small pixel-art texture sheets are redrawn sharp at high resolution.
// Same sheet layout (so every model's UVs still fit), scaled up; each cell is refilled with the
// average colour of the original cell (so the colours stay the same), and the cells with text or
// graphics are redrawn as clean vector drawings at full resolution.
import { smooth } from './real';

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
export function hiAtlas(T, { src, w, h, scale, rects, paint = {}, noGrain = [] }){
  const c = document.createElement('canvas'); c.width = w*scale; c.height = h*scale;
  const tex = smooth(T, new T.CanvasTexture(c));
  const img = new Image(); img.src = src;
  let avg = {};
  const draw = ()=>{
    if (!img.complete || !img.naturalWidth) return;
    const x = c.getContext('2d');
    if (!Object.keys(avg).length){
      const o = document.createElement('canvas'); o.width = w; o.height = h; const ox = o.getContext('2d', { willReadFrequently: true });
      ox.drawImage(img, 0, 0);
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
      x.fillStyle = avg[n]; x.fillRect(r.x - scale*.5, r.y - scale*.5, r.w + scale, r.h + scale);
      if (paint[n]) paint[n](x, r, avg[n]);
      else if (!noGrain.includes(n) && !avg[n].endsWith(',0.000)')) grain(x, r.x, r.y, r.w, r.h);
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
