// Terms & Conditions doormat: the user's artwork on the shared plush mat.
// Accept or Decline, on the print or with the buttons; the chosen printed button presses in.
import { createPlushMat, inBox } from './plushmat';

export function initTerms(T) {
const BTNS = { decline: [260, 370, 103, 30], accept: [382, 370, 104, 30] };
const LABEL = { decline: ['Decline', 'Declined'], accept: ['Accept', 'Accepted'] };
let choice = null;   // null | 'accept' | 'decline'

// redraw the two buttons a touch heavier so their labels survive the shrink to texels;
// the pressed one goes dark grey, using only the artwork's own greys
function paint(x){
  for (const k of ['decline', 'accept']){
    const [bx, by, bw, bh] = BTNS[k], on = choice === k;
    x.fillStyle = on ? '#6f6f6f' : '#d9d9d9'; x.fillRect(bx, by, bw, bh);
    x.strokeStyle = '#3d3d3d'; x.lineWidth = 3; x.strokeRect(bx, by, bw, bh);
    x.fillStyle = on ? '#f2f2f2' : '#111'; x.font = '600 18px Helvetica, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(LABEL[k][on ? 1 : 0], bx + bw/2, by + bh/2 + 1);
  }
}

const mat = createPlushMat(T, { key: 'terms', src: '/textures/terms-print.png', paint,
  onPick: (u, v)=>{ for (const k in BTNS) if (inBox(u, v, BTNS[k])) choose(k); } });
const btns = mat.ROOT.querySelectorAll('[data-c]');
function choose(k){ choice = choice === k ? null : k; mat.repaint(); btns.forEach(b=>mat.press(b, b.dataset.c === choice)); }
btns.forEach(b=>b.addEventListener('click', ()=>choose(b.dataset.c)));

// hooks for offline export
window.__terms = { ...mat, choose };
}
