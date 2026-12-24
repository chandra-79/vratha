// A small logo that moves in step with the page and always comes back to its still picture.
// <canvas data-steps="steps.webp" data-still="mark-128.png" width="128" height="128"></canvas>  then  logoMotion(canvas)
// The mark never passes over more than a picture and a half at a time, so after a quick scroll it still travels its whole path and never seems to jump.
// It draws only while something moves, and stays still under Reduce Motion.
function logoMotion(canvas, { steps = 48, across = 8, lap = 1100 } = {}) {
  const x = canvas.getContext('2d'), still = matchMedia('(prefers-reduced-motion: reduce)'), one = new Image(), all = new Image();
  let place = 0, owed = 0, way = 1, quiet = 1, spin = 0, from = scrollY, before = 0, moving = false, drawn = -1;
  const S = canvas.width, mod = n => ((n % 1) + 1) % 1;
  const draw = () => {
    const n = Math.round(mod(place) * steps) % steps; if (n === drawn) return;
    const sheet = n && all.complete && all.naturalWidth, pic = sheet ? all : one; if (!pic.complete || !pic.naturalWidth) return;
    x.clearRect(0, 0, S, S); if (sheet) { const c = all.naturalWidth / across; x.drawImage(all, n % across * c, Math.floor(n / across) * c, c, c, 0, 0, S, S); } else x.drawImage(one, 0, 0, S, S); drawn = n; canvas.dataset.step = n;
  };
  const frame = now => {
    const t = Math.min(.05, (now - before) / 1000); before = now; quiet += t; const most = Math.min(1.1 * t, 1.5 / steps);
    const part = Math.max(-most, Math.min(most, owed * (1 - Math.exp(-14 * t)))); owed = Math.abs(owed) < .001 ? 0 : owed - part; place += part;
    if (spin > 0) { const d = Math.min(spin, t / 3, most - Math.abs(part)); spin -= d; place += d; }
    else if (!owed && quiet > .3) { // Home by the way it was going, unless back is much nearer.
      const p = mod(place), left = p < 1e-4 || p > .9999 ? 0 : way > 0 ? 1 - p : p, dir = left > .6 ? -way : way, far = left > .6 ? 1 - left : left, d = Math.min(far, t * Math.max(.05, Math.min(.6, far * 3)), most);
      place = far <= d + 1e-4 ? 0 : place + dir * d; if (far > d + 1e-4) way = dir;
    }
    draw(); moving = !(place === 0 && !owed && spin <= 0); if (moving) requestAnimationFrame(frame);
  };
  const go = () => { if (moving || document.hidden) return; moving = true; before = performance.now(); requestAnimationFrame(frame); };
  one.onload = draw; one.src = canvas.dataset.still; all.src = canvas.dataset.steps;
  addEventListener('scroll', () => { const by = (scrollY - from) / lap; from = scrollY; if (!by || still.matches) return; owed = Math.max(-1, Math.min(1, owed + by)); way = Math.sign(by); quiet = 0; go(); }, { passive: true });
  return { play() { if (still.matches) return; spin = 1; go(); } };
}

logoMotion(document.getElementById('logo'));
