import { useEffect, useRef, useState, type CSSProperties, type FormEvent } from 'react';
import { InternationalizationProvider } from '@astryxdesign/core/i18n';
import de from '@astryxdesign/core/locales/de-DE.generated.js';
import { Theme } from '@astryxdesign/core/theme';
import { Button } from '@astryxdesign/core/Button';
import { Collapsible, CollapsibleGroup } from '@astryxdesign/core/Collapsible';
import { FormLayout } from '@astryxdesign/core/FormLayout';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Selector } from '@astryxdesign/core/Selector';
import { TextArea } from '@astryxdesign/core/TextArea';
import { TextInput } from '@astryxdesign/core/TextInput';
import { praxis1030Theme } from './praxis-1030';
import { MAIL, MOBILE, ROUTE, SERVICES, SITE, STEPS, TEL, TREATMENTS, VOICES } from './content';
import { SPAN, WEEK, clock, status, viennaNow } from './hours';
import type { HeroHandle } from './three/hero';
import logo from './assets/logo.webp';
import signatur from './assets/signatur.webp';
import spiegel from './assets/spiegel.webp';

const NAV = [['Ordination', '#ordination'], ['Behandlungen', '#behandlungen'], ['Öffnungszeiten', '#zeiten'], ['Kontakt', '#kontakt']];
const calm = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Vienna's clock, read after mount so the prerendered page stays valid all day. */
function useNow() {
  const [now, set] = useState<ReturnType<typeof viennaNow> | null>(null);
  useEffect(() => { const f = () => set(viennaNow()); f(); const id = setInterval(f, 30_000); return () => clearInterval(id); }, []);
  return now;
}

function Phone() {
  return <svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 3.5h3.2l1.6 4.3-2 1.6a12.5 12.5 0 0 0 5.8 5.8l1.6-2 4.3 1.6V18a2.5 2.5 0 0 1-2.7 2.5C10 20 4 14 2.5 6.2A2.5 2.5 0 0 1 5 3.5Z" transform="translate(1)" /></svg>;
}

function Header() {
  const [solid, setSolid] = useState(false);
  const [open, setOpen] = useState(false);
  const [asking, setAsking] = useState(false);
  const now = useNow();
  const st = now && status(now.day, now.hour);
  useEffect(() => {
    const hero = document.getElementById('start')!;
    const io = new IntersectionObserver(([e]) => setSolid(!e.isIntersecting), { rootMargin: '-80px 0px 0px 0px' });
    io.observe(hero);
    // The action bar would cover the form it leads to.
    const form = new IntersectionObserver(([e]) => setAsking(e.isIntersecting));
    form.observe(document.getElementById('kontakt')!);
    const esc = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false);
    addEventListener('keydown', esc);
    return () => { io.disconnect(); form.disconnect(); removeEventListener('keydown', esc); };
  }, []);
  return (
    <>
      <header className="nav" data-solid={solid || open || undefined}>
        <div className="container nav__row">
          <a className="nav__logo" href="#start" aria-label="Dr. Umar Alhujazy, Zahnarzt, zum Seitenanfang" onClick={() => setOpen(false)}>
            <img src={logo} width="1016" height="200" alt="" />
          </a>
          <nav aria-label="Hauptmenü" className="nav__links" id="menu" data-open={open || undefined}>
            {NAV.map(([t, h]) => <a key={h} href={h} onClick={() => setOpen(false)}>{t}</a>)}
          </nav>
          <p className="nav__status" role="status">{st?.text}</p>
          <a className="nav__tel" href={TEL.href}><Phone />{TEL.label}</a>
          <button type="button" className="nav__toggle" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>{open ? 'Schließen' : 'Menü'}</button>
        </div>
      </header>
      <div className="dock" data-on={(solid && !asking) || undefined} inert={!solid || asking}>
        <Button label="Termin anfragen" variant="primary" size="lg" href="#kontakt" />
        <a className="dock__tel" href={TEL.href} aria-label={`Anrufen: ${TEL.label}`}><Phone /></a>
      </div>
    </>
  );
}

function Hero() {
  const canvas = useRef<HTMLCanvasElement>(null), slot = useRef<HTMLDivElement>(null), handle = useRef<HeroHandle>(null);
  const [paused, setPaused] = useState(false);
  const [live, setLive] = useState(false);
  useEffect(() => {
    let gone = false;
    const still = calm();
    setPaused(still);
    import('./three/hero').then(({ mountHero }) => {
      if (gone || !canvas.current || !slot.current) return;
      try { handle.current = mountHero(canvas.current, slot.current, still); setLive(true); } catch (e) { console.warn('3D-Modell nicht verfügbar', e); /* the CSS gradient stays */ }
    });
    return () => { gone = true; handle.current?.dispose(); handle.current = null; };
  }, []);
  const toggle = () => { handle.current?.setPaused(!paused); setPaused(!paused); };
  return (
    <section className="hero" id="start">
      <canvas ref={canvas} className="hero__canvas" data-live={live || undefined} aria-hidden="true" />
      <div className="container hero__grid">
        <h1 className="hero__head"><span>Gesunde Zähne</span> <span>in sicheren Händen</span></h1>
        <div ref={slot} className="hero__slot" role="img" aria-label="Drehbares 3D-Modell eines Backenzahns, halb Netz, halb Zahnschmelz, wie im Logo der Ordination" />
        <div className="hero__side">
          <p className="hero__lede">Dr. Umar Alhujazy, Zahnarzt in Wien Landstraße. Für alle Kassen und privat.</p>
          <div className="hero__actions">
            <Button label="Termin anfragen" variant="primary" size="lg" href="#kontakt" />
            <a className="textlink" href={TEL.href}><Phone />Anrufen</a>
          </div>
        </div>
        {live && <button type="button" className="hero__pause" onClick={toggle} aria-label={paused ? 'Bewegung starten' : 'Bewegung anhalten'}><svg className="icon" viewBox="0 0 24 24" aria-hidden="true"><path d={paused ? 'M8 5v14l11-7Z' : 'M9 5v14M15 5v14'} /></svg></button>}
      </div>
    </section>
  );
}

function Doctor() {
  return (
    <section className="doctor container" id="ordination">
      <h2 className="doctor__head rise">Bei jedem Besuch derselbe Zahnarzt</h2>
      <figure className="doctor__photo" data-slot="ordination" data-alt="Dr. Umar Alhujazy in seiner Ordination">
        <img src={spiegel} width="1132" height="1068" loading="lazy" alt="Eine Patientin betrachtet ihr Lächeln in einem runden Handspiegel" />
      </figure>
      <div className="doctor__text rise">
        <p className="lead">Verlieren Sie sich nicht im System großer Praxen. Hier kennt man Sie und Ihre Zahngeschichte.</p>
        <blockquote className="doctor__quote">
          <p>Ich glaube an eine individuelle Betreuung, bei der Ihre Bedürfnisse und Wünsche im Mittelpunkt stehen.</p>
          <footer><span className="signature" style={{ '--sig': `url("${signatur}")` } as CSSProperties} role="img" aria-label="Dr. Umar Alhujazy" /></footer>
        </blockquote>
      </div>
      <dl className="doctor__facts rise">
        <div><dt>Neue Patienten</dt><dd>sind willkommen, Termine rasch möglich</dd></div>
        <div><dt>Dilan und Sheni</dt><dd>unterstützen Sie als Zahnarztassistentinnen</dd></div>
        <div><dt>Alle Kassen und privat</dt><dd>von der Kontrolle bis zum Implantat</dd></div>
      </dl>
    </section>
  );
}

const N = TREATMENTS.length;
function Explorer() {
  const wrap = useRef<HTMLDivElement>(null), canvas = useRef<HTMLCanvasElement>(null), bar = useRef<HTMLOListElement>(null);
  const [active, setActive] = useState(0);
  const read = () => {
    const b = wrap.current!.getBoundingClientRect();
    return Math.min(1, Math.max(0, -b.top / (b.height - innerHeight))) * N;
  };
  useEffect(() => {
    let gone = false, stop = () => {}, raf = 0;
    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (!wrap.current) return;
        const p = Math.min(read(), N - 0.001);
        setActive(Math.floor(p));
        bar.current?.style.setProperty('--p', String(p % 1));
      });
    };
    addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    // The model is only built once the visitor is close to it.
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      import('./three/explorer').then(({ mountExplorer }) => {
        if (gone || !canvas.current) return;
        try { stop = mountExplorer(canvas.current, read, calm()); } catch (e) { console.warn('3D-Modell nicht verfügbar', e); /* the text carries the section */ }
      });
    }, { rootMargin: '900px' });
    io.observe(wrap.current!);
    return () => { gone = true; removeEventListener('scroll', onScroll); io.disconnect(); stop(); };
  }, []);
  const go = (i: number) => {
    const w = wrap.current!;
    scrollTo({ top: w.getBoundingClientRect().top + scrollY + ((i + 0.88) / N) * (w.offsetHeight - innerHeight), behavior: calm() ? 'auto' : 'smooth' });
  };
  const t = TREATMENTS[active];
  return (
    <section className="explorer" id="behandlungen" ref={wrap} style={{ '--n': N } as CSSProperties}>
      <div className="explorer__stage">
        <div className="container explorer__grid">
          <h2 className="explorer__head">Sehen Sie, was mit Ihrem Zahn passiert</h2>
          <ol className="explorer__list" ref={bar}>
            {TREATMENTS.map((x, i) => (
              <li key={x.name}>
                <button type="button" aria-current={i === active ? 'step' : undefined} onClick={() => go(i)}>{x.name}</button>
              </li>
            ))}
          </ol>
          <canvas ref={canvas} className="explorer__canvas" role="img" aria-label={`3D-Modell: ${t.shows}`} />
          <div className="explorer__text" aria-live="polite" key={active}>
            <h3>{t.name}</h3>
            <p className="explorer__body">{t.text}</p>
            <p className="explorer__pay">{t.pay}</p>
          </div>
        </div>
      </div>
    </section>
  );
}

function Services() {
  const [kind, setKind] = useState<'kasse' | 'privat'>('kasse');
  return (
    <section className="services container">
      <div className="services__head">
        <h2>Alle Leistungen</h2>
        <SegmentedControl label="Abrechnung" size="lg" value={kind} onChange={(v) => setKind(v as 'kasse' | 'privat')}>
          <SegmentedControlItem value="kasse" label="Auf Kasse" />
          <SegmentedControlItem value="privat" label="Privat" />
        </SegmentedControl>
      </div>
      <CollapsibleGroup key={kind} type="single" defaultValue={SERVICES[kind][0][0]} hasDividers density="spacious" className="services__list">
        {SERVICES[kind].map(([name, text]) => (
          <Collapsible key={name} value={name} trigger={<span className="services__name">{name}</span>}>
            <p className="services__text">{text}</p>
          </Collapsible>
        ))}
      </CollapsibleGroup>
    </section>
  );
}

function Steps() {
  return (
    <section className="steps">
      <div className="container">
        <h2 className="rise">In vier Schritten zur Behandlung</h2>
        <ol className="steps__list rise">
          {STEPS.map(([t, d]) => <li key={t}><h3>{t}</h3><p className="steps__text">{d}</p></li>)}
        </ol>
      </div>
    </section>
  );
}

function Voices() {
  return (
    <section className="voices">
      <div className="voices__glaze" aria-hidden="true" />
      <div className="container voices__grid">
        <h2>Das sagen Patienten</h2>
        {VOICES.map((v, i) => <blockquote key={i} className="rise"><p>„{v}“</p></blockquote>)}
      </div>
    </section>
  );
}

function Hours() {
  const now = useNow();
  const st = now && status(now.day, now.hour);
  const pos = (h: number) => (h - SPAN.from) / (SPAN.to - SPAN.from);
  const inside = now && now.hour >= SPAN.from && now.hour <= SPAN.to;
  return (
    <section className="hours container" id="zeiten">
      <div className="hours__head">
        <h2>Öffnungszeiten</h2>
        <p className="lead" role="status">{st?.text}</p>
      </div>
      <table className="week">
        <caption className="visually-hidden">Öffnungszeiten nach Wochentag</caption>
        <tbody>
          {WEEK.map((d, i) => (
            <tr key={d.name} data-today={now?.day === i || undefined}>
              <th scope="row">{d.name}</th>
              <td className="week__track" aria-hidden="true">
                {d.slots.map(([a, b]) => <span key={a} className="week__bar" style={{ '--a': pos(a), '--b': pos(b), '--i': i } as CSSProperties} />)}
                {now?.day === i && inside && <span className="week__now" style={{ '--a': pos(now.hour) } as CSSProperties} />}
              </td>
              <td className="week__time">{d.slots.length ? d.slots.map(([a, b]) => <span key={a}>{clock(a)} bis {clock(b)}</span>) : 'Geschlossen'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

const EMPTY = { vorname: '', nachname: '', email: '', telefon: '', betreff: 'Terminanfrage', nachricht: '' };
type Field = keyof typeof EMPTY;
function Contact() {
  const [f, setF] = useState(EMPTY);
  const [err, setErr] = useState<Partial<Record<Field, string>>>({});
  const [note, setNote] = useState('');
  const form = useRef<HTMLFormElement>(null);
  const bind = (k: Field) => ({
    value: f[k], htmlName: k, size: 'lg' as const, width: '100%',
    onChange: (v: string) => { setF((s) => ({ ...s, [k]: v })); setErr((e) => ({ ...e, [k]: undefined })); },
    status: err[k] ? { type: 'error' as const, message: err[k] } : undefined,
  });
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const bad: typeof err = {};
    if (!/^\S+@\S+\.\S+$/.test(f.email)) bad.email = 'Bitte vollständig angeben, zum Beispiel name@example.com.';
    if (f.telefon.replace(/\D/g, '').length < 6) bad.telefon = 'Bitte eine Nummer angeben, unter der wir Sie erreichen.';
    if (!f.nachricht.trim()) bad.nachricht = 'Bitte kurz beschreiben, worum es geht.';
    setErr(bad);
    const first = Object.keys(bad)[0];
    if (first) { setNote(''); form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus(); return; }
    const body = `${f.nachricht}\n\n${f.vorname} ${f.nachname}\nTelefon: ${f.telefon}\nE-Mail: ${f.email}`;
    setNote('Ihr E-Mail-Programm öffnet sich mit der fertigen Nachricht. Gesendet wird erst dort.');
    location.href = `mailto:${MAIL}?subject=${encodeURIComponent(f.betreff)}&body=${encodeURIComponent(body)}`;
  };
  return (
    <section className="contact" id="kontakt">
      <div className="container contact__grid">
        <div className="contact__place">
          <h2 className="visually-hidden">Kontakt</h2>
          <div className="signs">
            <p className="sign sign--street"><span>3., Fasangasse</span></p>
            <p className="sign sign--number"><span>7</span></p>
          </div>
          <address>
            <p className="lead">Tür 22, 1030 Wien</p>
            <ul className="contact__ways">
              <li><a href={TEL.href}>{TEL.label}</a></li>
              <li><a href={MOBILE.href}>{MOBILE.label}</a></li>
              <li><a href={`mailto:${MAIL}`}>{MAIL}</a></li>
              <li><a href={ROUTE} target="_blank" rel="noopener noreferrer">Route planen</a></li>
            </ul>
          </address>
        </div>
        <form ref={form} className="contact__form" noValidate onSubmit={submit}>
          <h3>Termin anfragen</h3>
          <FormLayout>
            <div className="pair">
              <TextInput label="Vorname" autoComplete="given-name" {...bind('vorname')} />
              <TextInput label="Nachname" autoComplete="family-name" {...bind('nachname')} />
            </div>
            <div className="pair">
              <TextInput label="E-Mail" type="email" autoComplete="email" isRequired {...bind('email')} />
              <TextInput label="Telefon" type="tel" autoComplete="tel" isRequired {...bind('telefon')} />
            </div>
            <Selector label="Betreff" size="lg" width="100%" htmlName="betreff" options={['Terminanfrage', 'Kontrolluntersuchung', 'Sonstiges']} value={f.betreff} onChange={(v) => setF((s) => ({ ...s, betreff: v ?? '' }))} />
            <TextArea label="Nachricht" rows={4} isRequired {...bind('nachricht')} />
            <div className="contact__send">
              <Button label="Nachricht vorbereiten" type="submit" variant="primary" size="lg" />
              <p className="contact__note" aria-live="polite">{note}</p>
            </div>
          </FormLayout>
        </form>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="foot">
      <div className="container foot__row">
        <img className="foot__logo" src={logo} width="1016" height="200" alt="Dr. Umar Alhujazy, Zahnarzt" />
        <p>Ordination Dr. Umar Alhujazy, Fasangasse 7/22, 1030 Wien</p>
        <nav aria-label="Rechtliches"><a href={`${SITE}/impressum/`}>Impressum</a><a href={`${SITE}/datenschutzerklaerung/`}>Datenschutz</a></nav>
      </div>
    </footer>
  );
}

export function App() {
  useEffect(() => {
    document.documentElement.classList.add('js');
    const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { rootMargin: '0px 0px -12% 0px' });
    document.querySelectorAll('.rise, .week, .signs, .signature, .steps__list').forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, []);
  return (
    <InternationalizationProvider locale="de-DE" messages={{ 'de-DE': de }}>
      <Theme theme={praxis1030Theme} mode="light">
        <a className="skip" href="#ordination">Zum Inhalt</a>
        <Header />
        <main><Hero /><Doctor /><Explorer /><Services /><Steps /><Voices /><Hours /><Contact /></main>
        <Footer />
      </Theme>
    </InternationalizationProvider>
  );
}
