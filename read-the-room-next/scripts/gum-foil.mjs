// An original foil texture for the gum sticks: 2400 x 600, a front view of the shut stick
// (across: its length, bottom end at left; down: its width, -x side at top).
// Run from read-the-room-next: node scripts/gum-foil.mjs (writes public/textures/gum-foil.jpg and its bump map:
// the folded side, with its seam and end tucks) and node scripts/gum-foil.mjs --front (gum-foil-front.jpg: the
// smooth printed side, plain foil with no seam or tucks).
import sharp from 'sharp';
const FRONT = process.argv.includes('--front');
const W = 2400, H = 600, out = process.argv.slice(2).find((a)=>!a.startsWith('--')) || 'public/textures';
const NAME = FRONT ? 'gum-foil-front' : 'gum-foil';
const L = 2.95, SW = .72, PX = W/L;                       // px per inch along; across is H/SW
// seeded hash noise
let seed = FRONT ? 7654321 : 1234567;
const rnd = ()=>(seed = (seed*16807) % 2147483647)/2147483647;
const hash = (i, j, s)=>{ let h = (i*374761393 + j*668265263 + s*1442695041) | 0; h = (h ^ (h >>> 13))*1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0)/4294967295; };
const sm = (t)=>t*t*(3 - 2*t);
function vnoise(x, y, s){ const i = Math.floor(x), j = Math.floor(y), fx = sm(x - i), fy = sm(y - j);
  const a = hash(i, j, s), b = hash(i + 1, j, s), c = hash(i, j + 1, s), d = hash(i + 1, j + 1, s);
  return a + (b - a)*fx + (c - a)*fy + (a - b - c + d)*fx*fy; }
const fbm = (x, y, s, o = 4)=>{ let v = 0, a = .5, f = 1; for (let k = 0; k < o; k++){ v += a*vnoise(x*f, y*f, s + k); a *= .5; f *= 2.03; } return v; };

// crumple: a field of flat facets (Voronoi cells, each tilted its own way), so the light breaks into patches
const NF = 260, fx = [], fy = [], ftx = [], fty = [];
for (let k = 0; k < NF; k++){ fx.push(rnd()*W); fy.push(rnd()*H); ftx.push((rnd() - .5)*2); fty.push((rnd() - .5)*2); }
// creases: a few long, slightly bent lines
const creases = []; for (let k = 0; k < 18; k++){ const x0 = rnd()*W, y0 = rnd()*H, a = rnd()*Math.PI, len = 120 + rnd()*500;
  creases.push({ x0, y0, dx: Math.cos(a), dy: Math.sin(a), len, k: (rnd() < .5 ? 1 : -1)*(.5 + rnd()) }); }

const SEAM = .55*H, TOOTH = .1*PX, AMP = (.06/SW)*H/2;     // the zig-zag seam, matching the model's cut
const E0 = .0625*W, E1 = W - .0975*W;                      // the end tucks' edges
const height = new Float32Array(W*H), tone = new Float32Array(W*H);
const P = 7.5;                                             // the embossed grid's pitch, px
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++){
  const i = y*W + x;
  // facets: nearest cell's tilt
  let best = 1e9, bk = 0; for (let k = 0; k < NF; k++){ const dx = x - fx[k], dy = (y - fy[k])*1.6; const d = dx*dx + dy*dy; if (d < best){ best = d; bk = k; } }
  let facet = ftx[bk]*.5 + fty[bk]*.5;
  // the fine grid, warped a little by the crumple so it is not machine-perfect
  const wx = x + (fbm(x/90, y/90, 7) - .5)*6, wy = y + (fbm(x/90, y/90, 11) - .5)*6;
  const g = Math.cos(2*Math.PI*wx/P)*.5 + Math.cos(2*Math.PI*wy/P)*.5;
  // crease ridges
  let cr = 0; for (const c of creases){ const rx = x - c.x0, ry = y - c.y0, t = rx*c.dx + ry*c.dy; if (t < 0 || t > c.len) continue;
    const d = Math.abs(rx*c.dy - ry*c.dx); if (d < 6) cr += c.k*(1 - d/6)*Math.sin(Math.PI*t/c.len); }
  // the seam: a pressed ridge along a zig-zag
  let sm2 = 0; if (!FRONT && x > E0 - 10 && x < E1 + 10){ const f = ((x/TOOTH) % 1 + 1) % 1, zy = SEAM + AMP*(Math.abs(2*f - 1)*2 - 1); const d = Math.abs(y - zy);
    if (d < 5) sm2 = (1 - d/5)**1.5; }
  // the end tucks: a step down at each tuck's edge
  const tuck = FRONT ? 0 : (x < E0 ? 1 : 0) + (x > E1 ? 1 : 0);
  height[i] = g*.35 + cr*1.2 + sm2*5 + tuck*1.5 + fbm(x/40, y/40, 3)*1.5;
  tone[i] = facet*.28 + (fbm(x/260, y/140, 5) - .5)*1.4 + (fbm(x/22, y/22, 9) - .5)*.7 + (hash(x, y, 4) - .5)*.18;
}
// shade: light from the upper left catches slopes of the height field; facets and mottling set the brightness
const rgb = Buffer.alloc(W*H*3), bump = Buffer.alloc(W*H);
for (let y = 0; y < H; y++) for (let x = 0; x < W; x++){
  const i = y*W + x, hx = height[Math.min(W*H - 1, i + 1)] - height[Math.max(0, i - 1)], hy = height[Math.min(W*H - 1, i + W)] - height[Math.max(0, i - W)];
  let v = .7 + tone[i]*.36 - (hx*.4 + hy)*.17;
  // the long edges: a bright rim where the foil turns round the side, a shadow just inside it
  const e = Math.min(y, H - 1 - y); v += e < 8 ? .25*(1 - e/8) : e < 26 ? -.08*(1 - (e - 8)/18) : 0;
  // the tucks' edges: a thin dark fold line and a small sliver of white paper beside it
  for (const [ex, dir] of FRONT ? [] : [[E0, 1], [E1, -1]]){ const d = (x - ex)*dir;
    if (d > -3 && d < 3) v -= .25*(1 - Math.abs(d)/3);
    const top = y < SEAM, span = top ? SEAM - y : 0; if (top && d > 1 && d < 3 + span*.09 && span < 230 && span > 12) v = Math.max(v, .95); }
  v = Math.max(.15, Math.min(1, v));
  const c = Math.round(v*255); rgb[3*i] = c; rgb[3*i + 1] = Math.min(255, c + 1); rgb[3*i + 2] = Math.min(255, c + 4);
  bump[i] = Math.max(0, Math.min(255, 128 + height[i]*22));
}
await sharp(rgb, { raw: { width: W, height: H, channels: 3 } }).jpeg({ quality: 88 }).toFile(out + `/${NAME}.jpg`);
await sharp(bump, { raw: { width: W, height: H, channels: 1 } }).jpeg({ quality: 85 }).toFile(out + `/${NAME}-bump.jpg`);
