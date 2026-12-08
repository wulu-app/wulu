'use client';
import { useMemo, useState } from 'react';

// Thème « Glass » inspiré des apps beauté : fond photo, cartes en verre dépoli, parcours de réservation en 5 étapes.
const DAYS = ['Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam', 'Dim'];
const MONTHS = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
const SLOTS = ['09:30', '11:00', '14:00', '15:30', '17:00', '18:30'];

function nextDays(n) {
  const out = [];
  const d = new Date();
  for (let i = 1; out.length < n; i++) {
    const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() + i);
    if (x.getDay() === 0) continue; // fermé le dimanche (démo)
    out.push(x);
  }
  return out;
}

export default function GlassSite({ data, prestations, options, notes, gallery, onBack, themeSwitcher }) {
  const [step, setStep] = useState(0); // 0 = page, 1..5 = réservation
  const [pi, setPi] = useState(null);
  const [vi, setVi] = useState(0);
  const [opts, setOpts] = useState({});
  const [inspo, setInspo] = useState([]);
  const [tag, setTag] = useState('Tout');
  const [day, setDay] = useState(null);
  const [slot, setSlot] = useState(null);
  const [mode, setMode] = useState('acompte');
  const [paid, setPaid] = useState(false);

  const days = useMemo(() => nextDays(6), []);
  const hero = gallery[0]?.img;
  const p = pi != null ? prestations[pi] : null;
  const v = p ? p.variantes[vi] || p.variantes[0] : null;
  const optList = options.filter((o, i) => opts[i]);
  const total = (v?.prix || 0) + optList.reduce((a, o) => a + (o.prix || 0), 0);
  const due = mode === 'acompte' ? Math.round(total * 0.5 * 100) / 100 : total;

  const tags = useMemo(() => {
    const t = new Set(['Tout']);
    gallery.forEach((g) => {
      const c = (g.caption || '').toLowerCase();
      if (c.includes('chrome')) t.add('Chrome');
      if (c.includes('french')) t.add('French');
      if (/automn|🍁|🍂/.test(c)) t.add('Automne');
      if (/nails? arts?/.test(c)) t.add('Nail art');
      if (c.includes('capsule')) t.add('Capsule');
    });
    return [...t];
  }, [gallery]);
  const shown = gallery.filter((g) => tag === 'Tout' || (g.caption || '').toLowerCase().includes(tag.toLowerCase().replace('automne', 'automn')));

  function start(i) {
    setPi(i); setVi(0); setOpts({}); setStep(2); setPaid(false);
  }
  function toggleInspo(img) {
    setInspo((l) => (l.includes(img) ? l.filter((x) => x !== img) : [...l, img].slice(-6)));
  }
  const fmtDay = (d) => `${DAYS[(d.getDay() + 6) % 7]} ${d.getDate()} ${MONTHS[d.getMonth()]}`;

  return (
    <div className="glass-page" style={{ '--hero': hero ? `url("${hero}")` : 'none' }}>
      <div className="glass-bg" aria-hidden="true" />
      <div className="glass-top">
        <button type="button" className="glass-round" onClick={step === 0 ? onBack : () => setStep(step === 2 ? 0 : step - 1)} aria-label="Retour">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" aria-hidden="true"><path d="M15 18l-6-6 6-6" /></svg>
        </button>
        {themeSwitcher}
      </div>

      {step === 0 && (
        <div className="glass-col">
          <header className="glass-hero">
            {data.logo && <img className="glass-logo" src={data.logo} alt={`Logo de ${data.name}`} />}
            <h1 className="neon">{(data.name || '').toLowerCase().replace(/(^|\s)\S/g, (c) => c.toUpperCase())}</h1>
            <p className="glass-sub">{data.bio || `@${data.username}`}</p>
            <button type="button" className="glass-cta" onClick={() => setStep(1)}>Réserver</button>
          </header>

          <section className="glass-card">
            <h2>Prestations</h2>
            <ul className="glass-list">
              {prestations.map((x, i) => {
                const prices = x.variantes.map((y) => y.prix).filter((n) => n != null);
                return (
                  <li key={i}>
                    <button type="button" className="glass-row" onClick={() => start(i)}>
                      <span>
                        <strong>{x.nom}</strong>
                        <small>{x.variantes.length > 1 ? x.variantes.map((y) => y.nom).join(' · ') : x.variantes[0]?.surDevis ? 'Sur devis' : ''}</small>
                      </span>
                      <span className="glass-price">{prices.length ? `dès ${Math.min(...prices)} €` : 'Devis'}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
            {notes.length > 0 && <p className="glass-note">{notes.join(' ')}</p>}
          </section>

          <section className="glass-card">
            <h2>Réalisations</h2>
            <div className="glass-grid">
              {gallery.map((g, i) => (
                <button key={i} type="button" className="glass-tile" onClick={() => { toggleInspo(g.img); setStep(1); }}>
                  <img src={g.img} alt={g.caption ? g.caption.slice(0, 80) : `Réalisation ${i + 1}`} loading="lazy" />
                  <span>Je veux ça</span>
                </button>
              ))}
            </div>
          </section>
          <p className="glass-foot">Réservation sécurisée · paiement par Stripe</p>
        </div>
      )}

      {step === 1 && (
        <div className="glass-col">
          <h1 className="glass-title">Choisis ta prestation</h1>
          {inspo.length > 0 && <p className="glass-sub">Ton inspi est ajoutée ✓</p>}
          <ul className="glass-list glass-card">
            {prestations.map((x, i) => (
              <li key={i}>
                <button type="button" className="glass-row" onClick={() => start(i)}>
                  <span><strong>{x.nom}</strong></span>
                  <span className="glass-price">›</span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {step === 2 && p && (
        <div className="glass-col">
          <h1 className="glass-title">{p.nom}</h1>
          <section className="glass-card">
            <h2>Finition</h2>
            <div className="glass-chips">
              {p.variantes.map((x, k) => (
                <button key={k} type="button" aria-pressed={k === vi} onClick={() => setVi(k)}>
                  {x.nom}{x.prix != null ? ` · ${x.prix} €` : ''}
                </button>
              ))}
            </div>
          </section>
          {options.length > 0 && (
            <section className="glass-card">
              <h2>Options</h2>
              {options.map((o, i) => (
                <label key={i} className="glass-check">
                  <input type="checkbox" checked={!!opts[i]} onChange={() => setOpts((s) => ({ ...s, [i]: !s[i] }))} />
                  <span>{o.nom}</span>
                  <strong>+{o.prix} €</strong>
                </label>
              ))}
            </section>
          )}
          <button type="button" className="glass-cta wide" disabled={!v || v.surDevis} onClick={() => setStep(3)}>
            {v?.surDevis ? 'Sur devis : contacte la pro' : `Continuer · ${total} €`}
          </button>
        </div>
      )}

      {step === 3 && (
        <div className="glass-col">
          <h1 className="glass-title">Ajoute tes inspis</h1>
          <p className="glass-sub">Choisis jusqu'à 6 photos pour montrer le résultat que tu veux.</p>
          <div className="glass-chips scroll">
            {tags.map((t) => (
              <button key={t} type="button" aria-pressed={t === tag} onClick={() => setTag(t)}>{t}</button>
            ))}
          </div>
          <div className="glass-grid inspo">
            {shown.map((g, i) => {
              const on = inspo.includes(g.img);
              return (
                <button key={i} type="button" className={`glass-tile ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => toggleInspo(g.img)}>
                  <img src={g.img} alt={g.caption ? g.caption.slice(0, 80) : `Inspi ${i + 1}`} loading="lazy" />
                  <span className="plus" aria-hidden="true">{on ? '♥' : '+'}</span>
                </button>
              );
            })}
          </div>
          <button type="button" className="glass-cta wide" onClick={() => setStep(4)}>
            {inspo.length ? `Continuer avec ${inspo.length} inspi${inspo.length > 1 ? 's' : ''}` : 'Passer cette étape'}
          </button>
        </div>
      )}

      {step === 4 && (
        <div className="glass-col">
          <h1 className="glass-title">Quand ?</h1>
          <section className="glass-card">
            <div className="glass-chips">
              {days.map((d, i) => (
                <button key={i} type="button" aria-pressed={day === i} onClick={() => setDay(i)}>{fmtDay(d)}</button>
              ))}
            </div>
            {day != null && (
              <div className="glass-chips" style={{ marginTop: 14 }}>
                {SLOTS.map((s) => (
                  <button key={s} type="button" aria-pressed={slot === s} onClick={() => setSlot(s)}>{s}</button>
                ))}
              </div>
            )}
          </section>
          <button type="button" className="glass-cta wide" disabled={day == null || !slot} onClick={() => setStep(5)}>Voir le récap</button>
        </div>
      )}

      {step === 5 && p && v && (
        <div className="glass-col">
          <section className="glass-card recap">
            <div className="recap-head">
              {(inspo[0] || hero) && <img src={inspo[0] || hero} alt="" className="recap-img" />}
              <div>
                <span className="pill">{paid ? 'Réservé' : 'En attente'}</span>
                <strong className="recap-name">{p.nom}</strong>
                <small>{v.nom}{optList.length ? ` + ${optList.map((o) => o.nom.toLowerCase()).join(', ')}` : ''}</small>
                <div className="recap-pro">
                  {data.logo && <img src={data.logo} alt="" />}
                  <span>{data.name}</span>
                </div>
              </div>
            </div>
            <div className="recap-row">
              <div>
                <small>Inspis ajoutées</small>
                <div className="stack">
                  {inspo.length ? inspo.map((src, i) => <img key={i} src={src} alt={`Inspi ${i + 1}`} />) : <span>Aucune</span>}
                </div>
              </div>
              <div>
                <small>Date</small>
                <strong>{fmtDay(days[day])}</strong>
                <span>{slot}</span>
              </div>
            </div>
            <div className="glass-chips" role="group" aria-label="Mode de paiement">
              <button type="button" aria-pressed={mode === 'acompte'} onClick={() => setMode('acompte')}>Acompte 50 %</button>
              <button type="button" aria-pressed={mode === 'total'} onClick={() => setMode('total')}>Payer tout</button>
            </div>
            <button type="button" className="glass-cta wide" onClick={() => setPaid(true)} disabled={paid}>
              {paid ? 'Démo : paiement non activé' : `Payer ${due.toFixed(2).replace('.', ',')} €`}
            </button>
            <p className="glass-note center">
              {mode === 'acompte'
                ? `Acompte de 50 % déduit du total (${total} €). Le reste se règle sur place.`
                : `Total de ${total} € réglé en ligne.`}
            </p>
          </section>
        </div>
      )}
    </div>
  );
}
