(() => {
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];

  // header turns solid once the hero is off screen
  const head = $('.head'), hero = $('.hero');
  new IntersectionObserver(([e]) => head.classList.toggle('is-solid', !e.isIntersecting && e.boundingClientRect.top < 0), { rootMargin: '-80px 0px 0px 0px' }).observe(hero);

  // the fixed phone button steps aside while the form is on screen
  new IntersectionObserver(([e]) => document.body.classList.toggle('at-form', e.isIntersecting), { rootMargin: '0px 0px -80px 0px' }).observe($('#termin'));

  // phone menu closes on choice, on Escape and on a tap outside
  const menu = $('.menu');
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) menu.open = false; });
  addEventListener('keydown', (e) => { if (e.key === 'Escape' && menu.open) { menu.open = false; $('summary', menu).focus(); } });
  document.addEventListener('click', (e) => { if (menu.open && !menu.contains(e.target)) menu.open = false; });

  // services: the photo follows the open service; beside the photo one always stays open
  const besidePhoto = matchMedia('(min-width: 40.01rem)');
  const services = $$('.svc'), photos = $$('.svcs__photo img');
  photos.forEach((p) => { p.loading = 'eager'; });
  const show = (name) => {
    const old = photos.find((p) => p.classList.contains('is-on')), next = photos.find((p) => p.dataset.photo === name);
    if (old === next) return;
    photos.forEach((p) => p.classList.remove('was-on', 'is-on', 'wipe'));
    old.classList.add('was-on');
    next.classList.add('is-on', 'wipe');
  };
  services.forEach((s) => {
    s.addEventListener('toggle', () => { if (s.open) show(s.dataset.photo); });
    $('summary', s).addEventListener('click', (e) => { if (s.open && besidePhoto.matches) e.preventDefault(); });
  });
  if (!besidePhoto.matches) services[0].open = false;
  besidePhoto.addEventListener('change', () => { if (besidePhoto.matches && !services.some((s) => s.open)) services[0].open = true; });

  // sections play their entrance once
  document.documentElement.classList.add('anim');
  const seen = new IntersectionObserver((all) => all.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); seen.unobserve(e.target); } }), { rootMargin: '0px 0px -22% 0px' });
  $$('.sec').forEach((s) => seen.observe(s));

  // moving band: button, and asleep while off screen
  const band = $('.band'), stop = $('.band__stop');
  stop.addEventListener('click', () => { const off = band.classList.toggle('is-stopped'); stop.setAttribute('aria-pressed', off); });
  new IntersectionObserver(([e]) => band.classList.toggle('is-away', !e.isIntersecting)).observe(band);

  // the row of rooms takes keyboard focus only where it can be scrolled
  const rooms = $('.rooms'), reach = () => rooms.scrollWidth > rooms.clientWidth + 1 ? rooms.setAttribute('tabindex', '0') : rooms.removeAttribute('tabindex');
  reach(); addEventListener('resize', reach);

  // moving photos in the hero: button, and asleep while off screen
  const hold = $('.rooms__stop');
  hold.addEventListener('click', () => { const off = hero.classList.toggle('is-stopped'); hold.setAttribute('aria-pressed', off); hold.setAttribute('aria-label', off ? 'Fotos weiterlaufen lassen' : 'Fotos anhalten'); });
  new IntersectionObserver(([e]) => hero.classList.toggle('is-away', !e.isIntersecting)).observe(hero);

  // form: checks itself, sends only when data-endpoint is set
  const form = $('#termin'), state = $('.form__state', form);
  const text = { 'f-name': 'Bitte tragen Sie Ihren Namen ein.', 'f-tel': 'Bitte tragen Sie eine Telefonnummer ein, zum Beispiel 0660 1234567.', 'f-ok': 'Bitte bestätigen Sie, dass wir zurückrufen dürfen.' };
  const test = (f) => {
    const ok = f.checkValidity(), err = document.getElementById(f.getAttribute('aria-describedby'));
    if (ok) f.removeAttribute('aria-invalid'); else f.setAttribute('aria-invalid', 'true');
    err.textContent = ok ? '' : text[f.id];
    return ok;
  };
  const fields = $$('[required]', form);
  fields.forEach((f) => f.addEventListener('input', () => { if (f.hasAttribute('aria-invalid')) test(f); }));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    state.textContent = '';
    const bad = fields.filter((f) => !test(f));
    if (bad.length) { bad[0].focus(); return; }
    if (!form.dataset.endpoint) { state.textContent = 'Es wurde nichts gesendet: Dieses Formular ist noch nicht verbunden. Bitte rufen Sie an, 01 798 45 82.'; return; }
    const button = $('button', form);
    button.disabled = true;
    try {
      const r = await fetch(form.dataset.endpoint, { method: 'POST', body: new FormData(form), headers: { Accept: 'application/json' } });
      if (!r.ok) throw new Error(r.status);
      form.reset();
      state.textContent = 'Danke, Ihre Anfrage ist angekommen. Wir rufen Sie zurück.';
    } catch {
      state.textContent = 'Das hat nicht geklappt. Bitte rufen Sie an, 01 798 45 82.';
    }
    button.disabled = false;
  });
})();
