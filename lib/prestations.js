// Lit les stories « Tarif » avec Claude (si ANTHROPIC_API_KEY est défini) et construit les offres.
const PROMPT = `Ces images sont les stories "tarifs" d'une professionnelle de la beauté (ongles, cils, sourcils...).
Construis son catalogue d'offres en regroupant intelligemment :
- une prestation de base par entrée (ex. "Gel X (pose américaine)", "Demi capsule", "Gainage") ;
- ses variantes de finition avec leur prix (ex. "Couleur unie" 35, "French" 40, "Nail art" 45) ;
- les options à part (ex. déposes, réparation d'ongle) ;
- les conditions ou remarques (ex. "pas de dépose extérieure", "nail art élaboré sur devis").
Réponds UNIQUEMENT avec ce JSON :
{"prestations":[{"nom":"...","categorie":"..." ou null,"duree":"..." ou null,"variantes":[{"nom":"...","prix":nombre ou null,"surDevis":true/false}]}],
 "options":[{"nom":"...","prix":nombre ou null}],
 "notes":["..."]}
Une prestation sans variantes a une seule variante nommée "Standard". N'invente aucun prix : null si illisible.`;

export async function readOffersFromImages(imageUrls) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key || !imageUrls.length) return null;

  const images = [];
  for (const url of imageUrls.slice(0, 6)) {
    try {
      const r = await fetch(url);
      if (!r.ok) continue;
      const type = (r.headers.get('content-type') || 'image/jpeg').split(';')[0];
      const data = Buffer.from(await r.arrayBuffer()).toString('base64');
      images.push({ type: 'image', source: { type: 'base64', media_type: type, data } });
    } catch {}
  }
  if (!images.length) return null;

  const res = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: {
      'x-api-key': key,
      'anthropic-version': '2023-06-01',
      'content-type': 'application/json',
    },
    body: JSON.stringify({
      model: process.env.ANTHROPIC_MODEL || 'claude-sonnet-5-5',
      max_tokens: 3000,
      messages: [{ role: 'user', content: [...images, { type: 'text', text: PROMPT }] }],
    }),
  });
  if (!res.ok) return null;
  const json = await res.json();
  const text = (json.content || []).map((c) => c.text || '').join('');
  const start = text.indexOf('{');
  const end = text.lastIndexOf('}');
  if (start < 0 || end < start) return null;
  try {
    return normalize(JSON.parse(text.slice(start, end + 1)));
  } catch {
    return null;
  }
}

function normalize(o) {
  const prestations = (o.prestations || [])
    .filter((p) => p && p.nom)
    .map((p) => ({
      nom: p.nom,
      categorie: p.categorie || null,
      duree: p.duree || null,
      variantes: (p.variantes || []).filter((v) => v && v.nom).map((v) => ({
        nom: v.nom,
        prix: typeof v.prix === 'number' ? v.prix : null,
        surDevis: !!v.surDevis,
      })),
    }));
  if (!prestations.length) return null;
  return {
    prestations,
    options: (o.options || []).filter((x) => x && x.nom).map((x) => ({ nom: x.nom, prix: typeof x.prix === 'number' ? x.prix : null })),
    notes: (o.notes || []).filter((n) => typeof n === 'string' && n.trim()),
  };
}

// Sans IA : on devine les prestations à partir des légendes et des titres de stories (sans prix).
const KEYWORDS = [
  ['Gel X (pose américaine)', /gel\s*x|am[ée]ricaine/i],
  ['Gainage', /gainage/i],
  ['Capsules', /capsule/i],
  ['Nail art', /nails?\s*arts?/i],
  ['Manucure russe', /russe/i],
  ['Pose gel', /\bgel\b/i],
  ['French', /french/i],
  ['Semi-permanent', /semi/i],
  ['Remplissage', /remplissage/i],
  ['Extension de cils', /extension|cils/i],
  ['Rehaussement de cils', /rehaussement/i],
  ['Sourcils', /sourcil|brow/i],
];

export function guessFromCaptions(texts) {
  const text = texts.join(' ');
  const prestations = KEYWORDS.filter(([, re]) => re.test(text)).map(([nom]) => ({
    nom,
    categorie: null,
    duree: null,
    variantes: [{ nom: 'Standard', prix: null, surDevis: false }],
  }));
  return { prestations, options: [], notes: [] };
}
