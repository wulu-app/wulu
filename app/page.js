'use client';
import { useEffect, useState } from 'react';
import { readOffersInBrowser } from '../lib/ocr-offers';
import GlassSite from './GlassSite';

const THEMES = {
  glass: { label: 'Glass', bg: '#FBE7F1', card: '#FFFFFF', ink: '#3A1530', muted: '#6E4A60', accent: '#B8306F', onAccent: '#FFFFFF', head: 'Sacramento, cursive', radius: '28px' },
  clean: { label: 'Clean girl', bg: '#F7F1EC', card: '#FFFFFF', ink: '#2A1E19', muted: '#6E5D55', accent: '#2A1E19', onAccent: '#F7F1EC', head: 'Fraunces, serif', radius: '18px' },
  y2k: { label: 'Y2K', bg: '#FCE8F3', card: '#FFFFFF', ink: '#3B0A2A', muted: '#7A3D63', accent: '#C2187A', onAccent: '#FFFFFF', head: '"Space Grotesk", sans-serif', radius: '24px' },
  luxe: { label: 'Luxe', bg: '#111010', card: '#1C1A19', ink: '#F3EBDD', muted: '#BFB3A2', accent: '#D4B074', onAccent: '#111010', head: '"Playfair Display", serif', radius: '6px' },
  street: { label: 'Street', bg: '#F2F2F0', card: '#FFFFFF', ink: '#111111', muted: '#555555', accent: '#111111', onAccent: '#D7FF3A', head: '"Space Grotesk", sans-serif', radius: '4px' },
};

const LOADING = [
  'On récupère ton profil…',
  'On trie tes plus belles réalisations…',
  'On lit tes stories à la une…',
  'On met en page ta vitrine…',
];

export default function Home() {
  const [link, setLink] = useState('');
  const [status, setStatus] = useState('form');
  const [error, setError] = useState('');
  const [data, setData] = useState(null);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (status !== 'loading') return;
    const t = setInterval(() => setStep((s) => Math.min(s + 1, LOADING.length - 1)), 6000);
    return () => clearInterval(t);
  }, [status]);

  async function generate(e) {
    e.preventDefault();
    setStatus('loading');
    setStep(0);
    setError('');
    try {
      const res = await fetch('/api/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ link }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Erreur');
      setData(json);
      setStatus('preview');
    } catch (err) {
      setError(err.message);
      setStatus('form');
    }
  }

  if (status === 'preview' && data) return <Preview data={data} onBack={() => setStatus('form')} />;

  return (
    <main className="landing">
      <div className="landing-inner">
        <p className="eyebrow">Wulu · pour les pros de la beauté</p>
        <h1>Ta page de réservation, créée depuis ton Insta en 60 secondes.</h1>
        <p className="sub">Colle ton @, ton profil ou ta plus belle réalisation. On s'occupe du reste.</p>
        <form onSubmit={generate} className="field">
          <label htmlFor="link" className="sr-only">Ton Instagram</label>
          <input
            id="link"
            value={link}
            onChange={(e) => setLink(e.target.value)}
            placeholder="@toncompte ou lien d'un post"
            disabled={status === 'loading'}
            required
          />
          <button type="submit" disabled={status === 'loading'}>
            {status === 'loading' ? 'Création…' : 'Créer ma page'}
          </button>
        </form>
        {status === 'loading' && <p className="loading" aria-live="polite">{LOADING[step]}</p>}
        {error && <p className="error" role="alert">{error}</p>}
        <p className="fine">Prototype de test · aucune donnée publiée</p>
      </div>
    </main>
  );
}

function Preview({ data, onBack }) {
  const [themeKey, setThemeKey] = useState('glass');
  const [prestations, setPrestations] = useState(data.prestations || []);
  const [options, setOptions] = useState(data.options || []);
  const [notes, setNotes] = useState(data.notes || []);
  const [source, setSource] = useState(data.prestationsSource);
  const [ocr, setOcr] = useState(null);

  useEffect(() => {
    if (['ia', 'interne'].includes(data.prestationsSource) || !data.tarifImages?.length) return;
    let cancelled = false;
    setOcr({ done: 0, total: data.tarifImages.length });
    readOffersInBrowser(data.tarifImages, (done, total) => !cancelled && setOcr({ done, total }))
      .then((offers) => {
        if (cancelled) return;
        setOcr(null);
        if (offers.prestations.length) {
          setPrestations(offers.prestations);
          setOptions(offers.options);
          setNotes(offers.notes);
          setSource('ocr');
        }
      })
      .catch(() => !cancelled && setOcr(null));
    return () => { cancelled = true; };
  }, [data]);
  const [showTarifs, setShowTarifs] = useState(false);
  const [picked, setPicked] = useState({});
  const t = THEMES[themeKey];
  const style = {
    '--bg': t.bg, '--card': t.card, '--ink': t.ink, '--muted': t.muted,
    '--accent': t.accent, '--on-accent': t.onAccent, '--head': t.head, '--radius': t.radius,
  };
  const seen = new Set();
  const gallery = [data.featured, ...data.posts]
    .filter(Boolean)
    .filter((g) => { const k = (g.caption || '') + '|' + (g.img || '').split('%3F')[0]; if (seen.has(k)) return false; seen.add(k); return true; })
    .slice(0, 9);

  const themeButtons = (
    <div className="themes" role="group" aria-label="Style de la page">
      {Object.entries(THEMES).map(([k, th]) => (
        <button key={k} type="button" aria-pressed={k === themeKey} onClick={() => setThemeKey(k)}>{th.label}</button>
      ))}
    </div>
  );
  if (themeKey === 'glass') {
    return (
      <>
        <GlassSite data={data} prestations={prestations} options={options} notes={notes} gallery={gallery} onBack={onBack} themeSwitcher={themeButtons} />
        <div className="paywall">
          <span>Aperçu Wulu · publie ta page pour 10 €/mois</span>
          <button type="button">Publier</button>
        </div>
      </>
    );
  }


  function editPrice(i, vi, value) {
    const n = value === '' ? null : Number(String(value).replace(',', '.').replace(/[^0-9.]/g, ''));
    setPrestations((list) =>
      list.map((p, j) =>
        j === i ? { ...p, variantes: p.variantes.map((v, k) => (k === vi ? { ...v, prix: Number.isFinite(n) ? n : null } : v)) } : p
      )
    );
  }

  return (
    <div className="page" style={style}>
      <div className="toolbar">
        <button type="button" className="ghost" onClick={onBack}>← Nouveau lien</button>
        <div className="themes" role="group" aria-label="Style de la page">
          {Object.entries(THEMES).map(([k, th]) => (
            <button key={k} type="button" aria-pressed={k === themeKey} onClick={() => setThemeKey(k)}>{th.label}</button>
          ))}
        </div>
      </div>

      <div className="phone">
        <header className="hero">
          {data.logo && <img className="logo" src={data.logo} alt={`Logo de ${data.name}`} />}
          <h1>{data.name}</h1>
          <p className="handle">@{data.username} · {data.followers.toLocaleString('fr-FR')} abonnés</p>
          {data.bio && <p className="bio">{data.bio}</p>}
          <a href="#prestations" className="cta">Réserver</a>
        </header>

        <section id="prestations">
          <h2>Prestations</h2>
          {ocr && (
            <p className="note" aria-live="polite">Lecture de tes stories « Tarif »… {ocr.done}/{ocr.total}</p>
          )}
          {!ocr && source === 'ocr' && (
            <p className="note">Offres créées depuis tes stories « Tarif ». Vérifie les prix avant de publier.</p>
          )}
          {!ocr && source === 'legendes' && (
            <p className="note">Prestations devinées d'après tes posts. Vérifie et ajoute tes prix.</p>
          )}
          {!ocr && source === 'aucune' && (
            <p className="note">On n'a pas trouvé tes tarifs. Tu pourras les ajouter en 1 minute.</p>
          )}
          {source === 'interne' && (
            <p className="note">Offres reprises de tes stories « Tarif » par l'équipe Wulu. Vérifie avant de publier.</p>
          )}
          {source === 'ia' && (
            <p className="note">Lu dans tes stories « Tarif ». Vérifie avant de publier.</p>
          )}
          <ul className="presta">
            {prestations.map((p, i) => {
              const vi = picked[i] ?? 0;
              const v = p.variantes[vi] || { nom: 'Standard', prix: null };
              return (
                <li key={i} className="card offer">
                  <div className="offer-head">
                    <div>
                      <strong>{p.nom}</strong>
                      {p.duree && <span className="muted"> · {p.duree}</span>}
                    </div>
                    {v.surDevis ? (
                      <span className="devis">Sur devis</span>
                    ) : (
                      <label className="price">
                        <span className="sr-only">Prix de {p.nom} {v.nom}</span>
                        <input value={v.prix ?? ''} placeholder="Prix ?" inputMode="decimal" onChange={(e) => editPrice(i, vi, e.target.value)} />
                        <span aria-hidden="true">€</span>
                      </label>
                    )}
                  </div>
                  {p.variantes.length > 1 && (
                    <div className="variants" role="group" aria-label={`Finition pour ${p.nom}`}>
                      {p.variantes.map((x, k) => (
                        <button key={k} type="button" aria-pressed={k === vi} onClick={() => setPicked((s) => ({ ...s, [i]: k }))}>
                          {x.nom}{x.prix != null ? ` · ${x.prix} €` : x.surDevis ? ' · devis' : ''}
                        </button>
                      ))}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
          {options.length > 0 && (
            <div className="options">
              <h3>Options</h3>
              <ul>
                {options.map((o, i) => (
                  <li key={i}><span>{o.nom}</span><strong>{o.prix != null ? `+${o.prix} €` : '—'}</strong></li>
                ))}
              </ul>
            </div>
          )}
          {notes.length > 0 && (
            <ul className="conditions">
              {notes.map((n, i) => <li key={i}>{n}</li>)}
            </ul>
          )}
          {data.tarifImages.length > 0 && (
            <button type="button" className="ghost small" onClick={() => setShowTarifs((v) => !v)}>
              {showTarifs ? 'Masquer' : 'Voir'} tes stories « Tarif » ({data.tarifImages.length})
            </button>
          )}
          {showTarifs && (
            <div className="stories">
              {data.tarifImages.map((src, i) => <img key={i} src={src} alt={`Story tarif ${i + 1}`} />)}
            </div>
          )}
        </section>

        {data.avantApres.length > 0 && (
          <section>
            <h2>Avant / après</h2>
            <div className="stories">
              {data.avantApres.map((src, i) => <img key={i} src={src} alt={`Avant après ${i + 1}`} loading="lazy" />)}
            </div>
          </section>
        )}

        {gallery.length > 0 && (
          <section>
            <h2>Réalisations</h2>
            <div className="grid">
              {gallery.map((g, i) => (
                <figure key={i}>
                  <img src={g.img} alt={g.caption ? g.caption.slice(0, 80) : `Réalisation ${i + 1}`} loading="lazy" />
                  <a href="#prestations" className="want">Je veux ça</a>
                </figure>
              ))}
            </div>
          </section>
        )}

        <footer className="foot">
          {data.highlightTitles.length > 0 && <p className="muted small">Stories lues : {data.highlightTitles.join(' · ')}</p>}
          {data.highlightsError && <p className="muted small">Stories indisponibles : {data.highlightsError}</p>}
        </footer>
      </div>

      <div className="paywall">
        <span>Aperçu Wulu · publie ta page pour 10 €/mois</span>
        <button type="button">Publier</button>
      </div>
    </div>
  );
}
