/* The logo is a tooth made of dots. Here the dots turn once, fly off and set the headline.
   The rest stay as a quiet tooth behind the text, come to rest after a few seconds, then follow pointer and scroll. */
(() => {
  const hero = document.querySelector('.hero'), h1 = hero.querySelector('.draw'), cv = hero.querySelector('.dots');
  const done = () => { h1.classList.remove('is-drawing'); h1.classList.add('is-done'); };
  if (matchMedia('(prefers-reduced-motion: reduce)').matches || !cv.getContext) { done(); cv.remove(); return; }
  const cx = cv.getContext('2d');
  const css = getComputedStyle(document.documentElement), tone = (n) => css.getPropertyValue(n).trim();
  const tones = [tone('--color-on-dark'), tone('--color-accent'), tone('--color-accent-active'), tone('--color-sun'), tone('--color-coral')];
  const pick = () => { const r = Math.random(); return r < 0.34 ? 0 : r < 0.64 ? 1 : r < 0.84 ? 2 : r < 0.93 ? 3 : 4; };
  const TOOTH = 'M150 130C165 95 205 100 240 125C275 100 315 95 330 130C352 175 350 240 328 300C322 340 326 400 312 470C304 520 296 556 282 556C266 556 268 510 262 460C258 420 250 398 240 398C230 398 222 420 218 460C212 510 214 556 198 556C184 556 176 520 168 470C154 400 158 340 152 300C130 240 128 175 150 130Z';
  const FLY = 800, WAIT = 650, SPREAD = 550, REST = 6000;
  const ease = (t) => 1 - Math.pow(1 - t, 4);
  let W, H, D, lead, letters = [], stay = [], tooth = {}, box, start = 0, raf = 0, turn = 0, aim = 0, visible = true;

  // each slice of the silhouette becomes a ring, so the flat logo gets a body
  const slices = (() => {
    const c = document.createElement('canvas'); c.width = 480; c.height = 600;
    const g = c.getContext('2d', { willReadFrequently: true }); g.fill(new Path2D(TOOTH));
    const px = g.getImageData(0, 0, 480, 600).data, out = [];
    for (let y = 104; y < 556; y += 3) for (let x = 120, from = -1; x < 361; x++) {
      const on = px[(y * 480 + x) * 4 + 3] > 127;
      if (on && from < 0) from = x;
      if (!on && from >= 0) { if (x - from > 3) out.push([y, (from + x) / 2, (x - from) / 2]); from = -1; }
    }
    return out;
  })();
  const total = slices.reduce((a, s) => a + s[2], 0);
  function onTooth() {
    let r = Math.random() * total, s = slices[0];
    for (const q of slices) { r -= q[2]; if (r <= 0) { s = q; break; } }
    const a = Math.random() * Math.PI * 2;
    return { x: (s[1] + s[2] * Math.cos(a) - 240) / 230, y: (s[0] + (Math.random() - 0.5) * 5 - 330) / 230, z: (s[2] * 0.6 * Math.sin(a)) / 230 };
  }
  function place(p, a) {
    const z = p.z * Math.cos(a) - p.x * Math.sin(a), k = 1 + z * 0.16;
    return [tooth.x + (p.x * Math.cos(a) + p.z * Math.sin(a)) * tooth.r * k, tooth.y + p.y * tooth.r * k, z];
  }
  function size() {
    const r = hero.getBoundingClientRect(); W = r.width; H = r.height; D = Math.min(devicePixelRatio || 1, 2);
    cv.width = W * D; cv.height = H * D; cx.setTransform(D, 0, 0, D, 0, 0);
    const b = h1.getBoundingClientRect(); box = { x: b.left - r.left, y: b.top - r.top, w: b.width, h: b.height };
    const l = hero.querySelector('.lead').getBoundingClientRect(), q = hero.querySelector('.acts').getBoundingClientRect(); lead = { x: l.left - r.left - 8, y: l.top - r.top - 4, r: l.right - r.left + 8, b: q.bottom - r.top + 4 };
    const small = W < 640;
    tooth = small ? { x: W * 0.5, y: box.y + box.h + 40, r: W * 0.5 } : { x: box.x + Math.min(box.w, 560) * 0.52, y: H * 0.53, r: Math.min(H * 0.44, 400) };
  }
  // where the ink of the real headline is, word by word
  function ink(count) {
    const c = document.createElement('canvas'); c.width = Math.ceil(box.w); c.height = Math.ceil(box.h + 40);
    const g = c.getContext('2d', { willReadFrequently: true }), st = getComputedStyle(h1), top = h1.getBoundingClientRect();
    g.font = `${st.fontWeight} ${st.fontSize} ${st.fontFamily}`; if ('letterSpacing' in g) g.letterSpacing = st.letterSpacing;
    const node = h1.firstChild, up = g.measureText('H').fontBoundingBoxAscent, range = document.createRange();
    for (const m of node.data.matchAll(/[^\s\u00a0]+/g)) {
      range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length);
      const q = range.getBoundingClientRect(); g.fillText(st.textTransform === 'uppercase' ? m[0].toUpperCase() : m[0], q.left - top.left, q.top - top.top + up);
    }
    const px = g.getImageData(0, 0, c.width, c.height).data, pts = [];
    for (let y = 0; y < c.height; y += 2) for (let x = 0; x < c.width; x += 2) if (px[(y * c.width + x) * 4 + 3] > 120) pts.push([x, y]);
    for (let i = pts.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [pts[i], pts[j]] = [pts[j], pts[i]]; }
    return pts.slice(0, count);
  }
  function make() {
    size();
    const small = W < 640;
    letters = ink(small ? 1000 : 2200).map(([x, y]) => ({ p: onTooth(), x, y, c: pick(), s: 0.9 + Math.random() * 0.9, d: (x / box.w) * SPREAD + Math.random() * 120, bend: (Math.random() - 0.5) * 120 }));
    stay = Array.from({ length: small ? 420 : 1100 }, () => ({ p: onTooth(), c: pick(), s: 0.7 + Math.random() * 0.9 }));
  }
  const dot = (x, y, s, c, a) => { if (x > lead.x && x < lead.r && y > lead.y && y < lead.b) a *= 0.3; /* keep small text and buttons clear */ if (a <= 0.02) return; cx.globalAlpha = a > 1 ? 1 : a; cx.fillStyle = tones[c]; cx.beginPath(); cx.arc(x, y, s, 0, 6.283); cx.fill(); };
  function frame(now) {
    raf = 0;
    if (!start) start = now;
    const t = now - start, show = Math.min(1, t / 350), end = WAIT + SPREAD + FLY + 300;
    // one full turn that starts and ends facing front, afterwards the tooth only answers pointer and scroll
    const u = Math.min(1, t / REST), own = -0.45 + (0.45 + 2 * Math.PI) * u * u * (3 - 2 * u);
    turn += (aim - turn) * 0.06;
    const a = own + turn;
    cx.clearRect(0, 0, W, H);
    const calm = 1 - 0.2 * Math.min(1, Math.max(0, (t - WAIT) / 900));
    for (const o of stay) { const [x, y, z] = place(o.p, a); dot(x, y, o.s, o.c, show * calm * (0.5 + z * 0.9)); }
    if (t < end) {
      for (const o of letters) {
        const [x, y, z] = place(o.p, a), k = Math.min(1, Math.max(0, (t - WAIT - o.d) / FLY)), e = ease(k), arc = Math.sin(e * Math.PI) * o.bend;
        const gone = Math.min(1, Math.max(0, (t - WAIT - o.d - FLY * 0.8) / 350));
        dot(x + (box.x + o.x - x) * e, y + (box.y + o.y - y) * e + arc, o.s, o.c, show * (0.5 + z * 0.9 + e * 0.6) * (1 - gone));
      }
      h1.style.setProperty('--p', `${(((t - WAIT - FLY * 0.62) / (SPREAD + 120)) * 114).toFixed(1)}%`);
    } else if (!h1.classList.contains('is-done')) { h1.style.removeProperty('--p'); done(); letters = []; }
    if (visible && (t < REST || Math.abs(aim - turn) > 0.002)) raf = requestAnimationFrame(frame);
  }
  const kick = () => { if (!raf && visible && start) raf = requestAnimationFrame(frame); };
  function go() { make(); h1.classList.add('is-drawing'); raf = requestAnimationFrame(frame); }

  const st = getComputedStyle(h1);
  Promise.race([document.fonts.load(`${st.fontWeight} ${st.fontSize} ${st.fontFamily}`), new Promise((r) => setTimeout(r, 1200))]).then(go).catch(done);
  let px = 0, py = 0;
  const steer = () => { aim = px + py; kick(); };
  if (matchMedia('(hover: hover)').matches) hero.addEventListener('pointermove', (e) => { px = (e.clientX / innerWidth - 0.5) * 1.4; steer(); });
  addEventListener('scroll', () => { if (visible) { py = scrollY / innerHeight * 1.6; steer(); } }, { passive: true });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; kick(); }).observe(hero);
  let wait; addEventListener('resize', () => { clearTimeout(wait); wait = setTimeout(() => { if (Math.abs(innerWidth - W) < 2 && letters.length === 0 && Math.abs(hero.offsetHeight - H) < 2) return; done(); letters = []; size(); if (!raf) raf = requestAnimationFrame(frame); }, 150); });
})();
