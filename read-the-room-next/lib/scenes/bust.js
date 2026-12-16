// The person from the pillowcase (the sleeper in pillow.js), redrawn to stand and face the viewer: the same
// traced side profile and head, with the torso carried further down and the shoulders broadened, so that
// from the front it reads as a head and shoulders rather than a side silhouette.
// Profile coordinates are the pillow's image pixels (770 x 886, face to the left, y down); below 886 the torso
// is new. The bust is built with its face toward -x, its bottom row at y = 0, and 1 px = S world units.

const FRONT = [[450,78],[330,104],[262,146],[226,205],[218,262],[196,290],[160,318],[142,342],[140,362],[160,380],[150,402],
  [144,420],[138,438],[146,452],[139,466],[136,500],[146,530],[178,548],[238,556],[284,580],[304,630],[322,700],[300,748],[262,806],[232,886],
  [222,960],[224,1040],[234,1120]];
const BACK = [[450,78],[540,96],[610,140],[660,210],[680,290],[672,370],[650,440],[612,500],[560,540],[540,560],[540,620],
  [556,690],[598,760],[650,830],[680,886],[694,960],[700,1040],[700,1120]];
// half-width across the shoulders at each height: the pillow's neck, then wider shoulders that run on down the torso
const WIDTH = [[78,0],[86,70],[100,120],[130,165],[180,195],[260,212],[360,212],[440,200],[500,180],[545,150],[575,118],
  [640,112],[700,124],[740,180],[780,300],[830,410],[886,455],[960,470],[1120,470]];
// the torso runs on straight below the last traced row (1120) to a rounded base, so the chest is deep enough for
// things worn round the neck to hang on
export const BUST_BOTTOM = 1320, BUST_END = 60, BUST_S = .0108;

// a smooth curve through the traced points (cubic, with each point's slope taken across its neighbours), so the
// surface has no creases where one straight piece of the tracing meets the next
const lerpAt = (pts, y)=>{
  const n = pts.length; if (y <= pts[0][0]) return pts[0][1]; if (y >= pts[n-1][0]) return pts[n-1][1];
  let i = 1; while (y > pts[i][0]) i++;
  const [y0, a] = pts[i-1], [y1, b] = pts[i], h = y1 - y0, u = (y - y0)/h;
  const slope = (k)=>{ const p = pts[Math.max(0, k - 1)], q = pts[Math.min(n - 1, k + 1)]; return (q[1] - p[1])/(q[0] - p[0]); };
  let m0 = slope(i - 1)*h, m1 = slope(i)*h;
  // keep it from bulging past the points where the tracing turns
  const d = b - a; if (d === 0){ m0 = m1 = 0; } else { if (m0/d < 0) m0 = 0; if (m1/d < 0) m1 = 0; if (m0/d > 3) m0 = 3*d; if (m1/d > 3) m1 = 3*d; }
  const u2 = u*u, u3 = u2*u;
  return (2*u3 - 3*u2 + 1)*a + (u3 - 2*u2 + u)*m0 + (-2*u3 + 3*u2)*b + (u3 - u2)*m1;
};
const FE = FRONT.map(([x, y])=>[y, x]), BE = BACK.map(([x, y])=>[y, x]);

// a point on (or `out` px outside) the bust's surface at height y (image px) and angle t round it:
// t = 0 at the front (the face), +-pi/2 at the sides (+z for t > 0), pi at the back
export function bustPoint(t, y, out = 0){
  const r = y > BUST_BOTTOM ? Math.sqrt(Math.max(.04, 1 - ((y - BUST_BOTTOM)/BUST_END)**2)) : 1;
  const xf = lerpAt(FE, y), xb = lerpAt(BE, y), c = (xf + xb)/2, a = r*(xb - xf)/2 + out, b = r*lerpAt(WIDTH, y) + out;
  const ct = Math.cos(t), z = b*Math.sin(t)*(1 - .32*Math.max(0, ct)**2);
  return [(c - a*ct - 450)*BUST_S, (BUST_BOTTOM - y)*BUST_S, z*BUST_S];
}

export function bustGeo(T){
  const ys = []; for (let y = 80; y < BUST_BOTTOM; y += y < 140 ? 2 : y < 600 ? 4 : 6) ys.push(y);
  for (let k = 0; k < 16; k++) ys.push(BUST_BOTTOM + BUST_END*Math.sin(k/16*Math.PI/2));
  const R = 72, pos = [], idx = [];
  pos.push(0, (BUST_BOTTOM - 78)*BUST_S, 0);   // crown
  for (const y of ys) for (let j = 0; j < R; j++) pos.push(...bustPoint(j/R*Math.PI*2, y));
  for (let j = 0; j < R; j++) idx.push(0, 1 + (j+1)%R, 1 + j);
  for (let r = 0; r < ys.length - 1; r++) for (let j = 0; j < R; j++){
    const a = 1 + r*R + j, b = 1 + r*R + (j+1)%R, c = a + R, d = b + R; idx.push(a, b, c, b, d, c); }
  const base = pos.length/3; pos.push(...bustPoint(0, BUST_BOTTOM + BUST_END*.999).map((v, i)=>i === 1 ? v : 0));
  pos[base*3] = (lerpAt(FE, BUST_BOTTOM)/2 + lerpAt(BE, BUST_BOTTOM)/2 - 450)*BUST_S;
  const last = 1 + (ys.length - 1)*R; for (let j = 0; j < R; j++) idx.push(base, last + j, last + (j+1)%R);
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
  g.computeVertexNormals(); return g;
}

// the bust's cross-section at height y (image px): its centre and half-depth front to back, and its half-width
export function bustSection(y){
  const r = y > BUST_BOTTOM ? Math.sqrt(Math.max(.04, 1 - ((y - BUST_BOTTOM)/BUST_END)**2)) : 1;
  const xf = lerpAt(FE, y), xb = lerpAt(BE, y);
  return { c: (xf + xb)/2, a: r*(xb - xf)/2, b: r*lerpAt(WIDTH, y) };
}
// roughly how far (image px) a point (X, Y, Z in image px, X about the image's x, Z side to side) is outside the bust;
// negative inside. Scaled from the cross-section's ellipse, narrowed toward the face as bustPoint is.
export function bustDist(X, Y, Z){
  if (Y > BUST_BOTTOM + BUST_END) return Y - BUST_BOTTOM - BUST_END + 50;
  // below the last row it's taken as standing straight down to the table, so nothing slips in under the rounded base
  const yy = Math.min(BUST_BOTTOM, Math.max(80, Y)), { c, a, b } = bustSection(yy);
  const u = (c - X)/Math.max(a, 1), v0 = Z/Math.max(b, 1), r0 = Math.hypot(u, v0) || 1e-6;
  const k = 1 - .32*Math.max(0, u/r0)**2, v = Z/Math.max(b*k, 1), r = Math.hypot(u, v);
  const e = (r - 1)*(a + b*k)/2;
  if (Y >= 80) return e;
  const dv = 80 - Y; return e > 0 ? Math.hypot(e, dv) : dv;
}
