// CAPTCHA doormat: the user's distorted-text CAPTCHA artwork on the shared plush mat.
// The box under the controls prints onto the mat; Verify checks it.
import { createPlushMat, inBox } from './plushmat';

export function initDoormat(T) {
const FIELD = [87, 303, 440, 32], BTN = [537, 303, 104, 32];
let typed = '', state = 'idle';   // idle | ok | bad

function paint(x){
  const [fx, fy, fw, fh] = FIELD, [bx, by, bw, bh] = BTN;
  // go over the artwork's hairlines and small labels a touch heavier, so they survive the shrink to texels
  x.strokeStyle = '#4d4d4d'; x.lineWidth = 3; x.strokeRect(87, 95, 554, 165); x.strokeRect(fx, fy, fw, fh); x.strokeRect(bx, by, bw, bh);
  x.fillStyle = '#efefed'; x.fillRect(84, 272, 190, 30); x.fillStyle = '#e4e4e4'; x.fillRect(bx+2, by+2, bw-4, bh-4);
  x.fillStyle = '#111'; x.font = '600 19px Helvetica, Arial, sans-serif'; x.textBaseline = 'alphabetic'; x.fillText('Type the word above:', 87, 293);
  if (state === 'idle'){ x.textAlign = 'center'; x.font = '600 18px Helvetica, Arial, sans-serif'; x.fillText('Verify', bx + bw/2, by + 23); x.textAlign = 'left'; }
  if (typed){ x.fillStyle = '#2a2a2a'; x.font = '500 26px Helvetica, Arial, sans-serif'; x.textBaseline = 'middle';
    x.save(); x.beginPath(); x.rect(fx+3, fy+2, fw-6, fh-4); x.clip(); x.fillText(typed, fx + 10, fy + fh/2 + 1); x.restore(); }
  if (state !== 'idle'){
    // only the artwork's own greys: a pressed, darker button and a dark grey note under the field
    const ok = state === 'ok';
    x.fillStyle = ok ? '#7a7a7a' : '#bdbdbd'; x.fillRect(bx+1, by+1, bw-2, bh-2);
    x.fillStyle = ok ? '#f2f2f2' : '#1e1e1e'; x.font = '600 19px Helvetica, Arial, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.fillText(ok ? 'Verified' : 'Try again', bx + bw/2, by + bh/2 + 1); x.textAlign = 'left';
    x.fillStyle = '#4a4a4a'; x.font = '500 21px Helvetica, Arial, sans-serif';
    x.fillText(ok ? 'Welcome in, human.' : 'Not quite. Try again.', fx, fy + fh + 24);
  }
}

const input = document.getElementById('doormat-word'), vb = document.getElementById('doormat-verify');
const norm = (t)=>t.toLowerCase().replace(/[^a-z]/g, '');
// clicking the printed field focuses the box; clicking the printed button verifies
const mat = createPlushMat(T, { key: 'doormat', src: '/textures/doormat-print.png', paint,
  onPick: (u, v)=>{ if (inBox(u, v, FIELD)) input.focus({preventScroll:true}); else if (inBox(u, v, BTN)) verify(); } });
function verify(){ state = norm(typed) === 'readtheroom' ? 'ok' : 'bad'; mat.repaint(); }
input.addEventListener('input', ()=>{ typed = input.value; state = 'idle'; mat.repaint(); });
vb.addEventListener('click', verify);
input.addEventListener('keydown', e=>{ if (e.key === 'Enter') verify(); });

// back to the default state after every tab change (see RESET_EVENT in useThree), with no easing
window.addEventListener('rtr-reset', ()=>{ typed = ''; state = 'idle'; input.value = ''; input.blur(); mat.repaint(); });

// hooks for offline export
window.__doormat = { ...mat, verify };
}
