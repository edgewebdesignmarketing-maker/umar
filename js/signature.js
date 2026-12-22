(() => {
  const sec = document.querySelector('.sig');
  if (!sec) return;
  const still = matchMedia('(prefers-reduced-motion: reduce)');
  const low = matchMedia('(min-width: 60.01rem) and (max-height: 679px)'); // too low to pin
  const wide = matchMedia('(min-width: 60.01rem)');
  const $ = (c) => sec.querySelector('.' + c);
  const el = Object.fromEntries(['s-logo', 's-open', 's-enam', 's-caries', 's-fill', 's-filldone', 's-root', 's-rootdone', 's-core', 's-crown', 's-l1', 's-l2', 's-l3', 's-l4', 's-labfix'].map((c) => [c, $(c)]));
  const fixed = [...sec.querySelectorAll('.s-labfix')];
  const steps = [...sec.querySelectorAll('.sig__step')];
  const ramp = (v, a, b) => Math.min(1, Math.max(0, (v - a) / (b - a)));
  const op = (name, v) => { el[name].style.opacity = v.toFixed(3); };
  let now = null, raf = 0, active = -1;

  // targets: [logo opens, filling, root canal, crown], each 0 to 1
  function targets() {
    const h = innerHeight, box = sec.getBoundingClientRect();
    if (wide.matches) {
      const q = ramp(-box.top, 0, box.height - h);
      return [ramp(-box.top, -0.45 * h, 0), ramp(q, 0.18, 0.34), ramp(q, 0.44, 0.60), ramp(q, 0.70, 0.88)];
    }
    const fig = $('sig__fig').getBoundingClientRect();
    return [ramp(-fig.top, -0.45 * h, -0.12 * h), ...steps.slice(1).map((s) => ramp(-s.getBoundingClientRect().top, -0.72 * h, -0.60 * h))];
  }
  function draw([o, f, r, k]) {
    op('s-logo', 1 - o);
    op('s-caries', 1 - ramp(f, 0, 0.5));
    op('s-fill', ramp(f, 0.4, 1) * (1 - r));
    op('s-filldone', ramp(r, 0, 0.5));
    op('s-root', ramp(r, 0.2, 1) * (1 - ramp(k, 0, 0.4)));
    op('s-rootdone', ramp(k, 0, 0.3));
    op('s-core', ramp(k, 0, 0.2));
    op('s-enam', 1 - ramp(k, 0.1, 0.45));
    op('s-crown', ramp(k, 0.3, 0.6));
    el['s-crown'].style.transform = `translateY(${(-40 * (1 - ramp(k, 0.3, 1))).toFixed(1)}px)`;
    op('s-l1', ramp(o, 0.7, 1) * (1 - ramp(f, 0, 0.4)));
    op('s-l2', ramp(f, 0.6, 1) * (1 - ramp(r, 0, 0.4)));
    op('s-l3', ramp(r, 0.6, 1) * (1 - ramp(k, 0, 0.4)));
    op('s-l4', ramp(k, 0.8, 1));
    fixed.forEach((g, i) => { g.style.opacity = (ramp(o, 0.7, 1) * (i === 0 ? 1 - ramp(k, 0, 0.3) : i === 2 ? 1 - ramp(r, 0, 0.4) : 1)).toFixed(3); });
    const a = k > 0.5 ? 3 : r > 0.5 ? 2 : f > 0.5 ? 1 : 0;
    if (a !== active) { active = a; steps.forEach((s, i) => { s.classList.toggle('is-now', i === a); if (i === a) s.setAttribute('aria-current', 'step'); else s.removeAttribute('aria-current'); }); }
  }
  function frame() {
    const t = targets();
    let moving = false;
    now = now ? now.map((v, i) => { const d = t[i] - v; if (Math.abs(d) < 0.002) return t[i]; moving = true; return v + d * 0.2; }) : t;
    draw(now);
    raf = moving ? requestAnimationFrame(frame) : 0;
  }
  const kick = () => { if (!raf && sec.classList.contains('is-live')) raf = requestAnimationFrame(frame); };
  function mode() {
    const live = !still.matches && !low.matches;
    sec.classList.toggle('is-live', live);
    now = null; active = -1;
    if (live) kick();
  }
  [still, low, wide].forEach((m) => m.addEventListener('change', mode));
  addEventListener('scroll', kick, { passive: true });
  addEventListener('resize', kick);
  mode();
})();
