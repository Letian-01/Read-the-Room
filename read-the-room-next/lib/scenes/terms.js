// Terms & Conditions doormat: the user's artwork on the shared plush mat.
// Accept or Decline, on the print or with the buttons; the chosen printed button presses in.
import { createPlushMat, inBox } from './plushmat';

export function initTerms(T) {
const BTNS = { decline: [260, 370, 103, 30], accept: [382, 370, 104, 30] };
const LABEL = { decline: ['Decline', 'Declined'], accept: ['Accept', 'Accepted'] };
let choice = null;   // null | 'accept' | 'decline'

// the printed terms, set over the artwork's placeholder in the same box, size and line pitch
const TERMS = 'By stepping onto this mat, you (\u201cthe Guest\u201d) agree to be bound by these Terms and Conditions in full. Entry is granted on a revocable basis and may be withdrawn by the Host at any time, with or without snacks. The Guest shall wipe both feet thoroughly and accepts liability for all mud, sand and glitter carried beyond this point. The Host may request the removal of shoes, offer tea, and discuss home renovation without prior notice. Pets on the premises are not bound by these Terms and will not honour them. Lingering in the doorway constitutes acceptance of an invitation to stay for dinner. These Terms may be amended by the Host at any time. Continued standing on this mat signifies agreement. If you have read this far, please knock.';
// measured from the placeholder: 11 lines on a 24 px pitch, first baseline at 101, ~583 px per full line
const BODY = { x: 67, y: 101, w: 600, lines: 11, pitch: 24, size: 19.5 };
let artImg = null;
function printTerms(x){
  // cover the placeholder with blank pile copied from the artwork's own empty bottom margin
  if (artImg?.complete && artImg.naturalWidth) for (let y = 82; y < 350; y += 30) x.drawImage(artImg, 60, 406, 610, 30, 60, y, 610, 30);
  else { x.fillStyle = '#efefed'; x.fillRect(60, 82, 610, 268); }
  let size = BODY.size, lines;
  for (;;){   // same size as the artwork unless the text would overrun the box
    x.font = `400 ${size}px "Myriad Pro", "Segoe UI", Helvetica, Arial, sans-serif`;
    lines = []; let line = '';
    for (const word of TERMS.split(' ')){ const t = line ? line + ' ' + word : word; if (x.measureText(t).width > BODY.w && line){ lines.push(line); line = word; } else line = t; }
    lines.push(line);
    if (lines.length <= BODY.lines || size < 12) break; size -= .5;
  }
  x.fillStyle = '#111'; x.textAlign = 'left'; x.textBaseline = 'alphabetic';
  lines.forEach((l, i)=>x.fillText(l, BODY.x, BODY.y + i * BODY.pitch * size / BODY.size));
}

// redraw the two buttons a touch heavier so their labels survive the shrink to texels;
// the pressed one goes dark grey, using only the artwork's own greys
function paint(x){
  printTerms(x);
  for (const k of ['decline', 'accept']){
    const [bx, by, bw, bh] = BTNS[k], on = choice === k;
    x.fillStyle = on ? '#6f6f6f' : '#d9d9d9'; x.fillRect(bx, by, bw, bh);
    x.strokeStyle = '#3d3d3d'; x.lineWidth = 3; x.strokeRect(bx, by, bw, bh);
    x.fillStyle = on ? '#f2f2f2' : '#111'; x.font = '600 18px Helvetica, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(LABEL[k][on ? 1 : 0], bx + bw/2, by + bh/2 + 1);
  }
}

artImg = new Image(); artImg.src = '/textures/terms-print.png'; artImg.onload = ()=>mat?.repaint();
const mat = createPlushMat(T, { key: 'terms', src: '/textures/terms-print.png', paint,
  onPick: (u, v)=>{ for (const k in BTNS) if (inBox(u, v, BTNS[k])) choose(k); } });
const btns = mat.ROOT.querySelectorAll('[data-c]');
function choose(k){ choice = choice === k ? null : k; mat.repaint(); btns.forEach(b=>mat.press(b, b.dataset.c === choice)); }
btns.forEach(b=>b.addEventListener('click', ()=>choose(b.dataset.c)));

// back to the default state after every tab change (see RESET_EVENT in useThree), with no easing
window.addEventListener('rtr-reset', ()=>{ choice = null; mat.repaint(); btns.forEach(b=>mat.press(b, false)); });

// hooks for offline export
window.__terms = { ...mat, choose };
}
