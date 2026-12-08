// Lit les tarifs écrits sur les stories « Tarif » avec Claude (si ANTHROPIC_API_KEY est défini).
const PROMPT = `Ces images sont les stories "tarifs" d'une professionnelle de la beauté.
Extrais toutes les prestations avec leur prix. Réponds UNIQUEMENT avec un tableau JSON :
[{"nom": "...", "prix": "45 €", "duree": "1 h" ou null, "categorie": "..." ou null}]
N'invente rien : si un prix n'est pas lisible, mets null.`;

export async function readPricesFromImages(imageUrls) {
  const key = process.env.ANTHROPIC_API_KEY;
  if (!key || !imageUrls.length) return null;

  const images = [];
  for (const url of imageUrls.slice(0, 4)) {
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
      max_tokens: 1500,
      messages: [{ role: 'user', content: [...images, { type: 'text', text: PROMPT }] }],
    }),
  });
  if (!res.ok) return null;
  const json = await res.json();
  const text = (json.content || []).map((c) => c.text || '').join('');
  const start = text.indexOf('[');
  const end = text.lastIndexOf(']');
  if (start < 0 || end < start) return null;
  try {
    const list = JSON.parse(text.slice(start, end + 1));
    return Array.isArray(list) ? list.filter((p) => p && p.nom) : null;
  } catch {
    return null;
  }
}

// Sans IA : on devine les prestations à partir des légendes des posts (sans prix).
const KEYWORDS = [
  ['Gainage', /gainage/i],
  ['Capsules', /capsule/i],
  ['Nail art', /nails?\s*arts?/i],
  ['Manucure russe', /russe|man\s*russe/i],
  ['Pose gel', /\bgel\b/i],
  ['French', /french/i],
  ['Semi-permanent', /semi/i],
  ['Remplissage', /remplissage/i],
  ['Extension de cils', /extension|cils/i],
  ['Rehaussement de cils', /rehaussement/i],
  ['Sourcils', /sourcil|brow/i],
];

export function guessFromCaptions(captions) {
  const text = captions.join(' ');
  return KEYWORDS.filter(([, re]) => re.test(text)).map(([nom]) => ({ nom, prix: null, duree: null, categorie: null }));
}
