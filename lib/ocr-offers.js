// Lecture GRATUITE des stories « Tarif » dans le navigateur de la visiteuse (Tesseract.js),
// puis regroupement en prestations / finitions / options / conditions.

const FINITIONS = [
  ['Couleur unie', /couleur\s*unie/i],
  ['French', /french/i],
  ['Nail art', /nails?\s*arts?/i],
  ['Baby boomer', /baby\s*boomer/i],
  ['Chrome', /chrome/i],
  ['Naturel', /naturel/i],
];
const OPTION = /^(d[ée]pose|r[ée]paration|suppl[ée]ment|option|ongle cass[ée])/i;
const NOTE = /(pas de|r[ée]aliser|merci|acompte|annulation|retard|uniquement|sur rendez)/i;
const HEADER = /^(tarifs?|prix|prestations?|menu|carte)$/i;
const PRICE_END = /^(.*?)[\s.:·\-–—]*(\d{1,3}(?:[.,]\d{1,2})?)\s*(?:€|e|eur|euros?)?\s*$/i;
const DEVIS_END = /^(.*?)[\s.:·\-–—]*sur\s*devis\s*$/i;

export async function readOffersInBrowser(imageUrls, onProgress) {
  const { createWorker } = await import('tesseract.js');
  const worker = await createWorker('fra');
  const lines = [];
  try {
    for (let i = 0; i < imageUrls.length; i++) {
      onProgress?.(i + 1, imageUrls.length);
      const { data } = await worker.recognize(imageUrls[i]);
      lines.push(...data.text.split('\n'));
    }
  } finally {
    await worker.terminate();
  }
  return buildOffers(lines);
}

export function buildOffers(rawLines) {
  const items = [];
  const notes = [];
  let last = null;
  let lastWasNote = false;

  for (const raw of rawLines) {
    const line = raw.replace(/\s+/g, ' ').replace(/[|_~*]/g, '').trim();
    if (line.length < 3 || HEADER.test(line)) continue;

    const devis = line.match(DEVIS_END);
    const priced = !devis && line.match(PRICE_END);
    if (devis || (priced && priced[1].trim().length >= 3)) {
      const nom = clean((devis || priced)[1]);
      last = { nom, prix: devis ? null : Number(priced[2].replace(',', '.')), surDevis: !!devis };
      items.push(last);
      lastWasNote = false;
    } else if (lastWasNote && !/\d/.test(line)) {
      notes[notes.length - 1] += ' ' + line;
    } else if (NOTE.test(line) || line.length > 40) {
      notes.push(line);
      last = null;
      lastWasNote = true;
    } else if (last && line.length <= 30 && !/\d/.test(line)) {
      // Suite du nom sur la ligne suivante (ex. « Gel x (pose américaine) 35 » puis « Couleur unie »)
      last.nom = clean(last.nom + ' ' + line);
    }
  }

  const options = [];
  const groups = new Map();
  for (const it of items) {
    if (OPTION.test(it.nom)) {
      options.push({ nom: it.nom, prix: it.prix });
      continue;
    }
    let fin = FINITIONS.find(([, re]) => re.test(it.nom));
    let base = clean(fin ? it.nom.replace(fin[1], '') : it.nom) || it.nom;
    // « Nails art élaboré » : la finition EST la prestation, on garde le nom complet
    if (fin && base.split(' ').length < 2 && it.nom.search(fin[1]) === 0) {
      base = clean(it.nom);
      fin = null;
    }
    const variante = fin ? fin[0] : 'Standard';
    const key = base.toLowerCase();
    if (!groups.has(key)) groups.set(key, { nom: base, categorie: null, duree: null, variantes: [] });
    groups.get(key).variantes.push({ nom: variante, prix: it.prix, surDevis: it.surDevis });
  }

  return { prestations: mergeSimilar([...groups.values()]), options, notes: dedupe(notes) };
}

// « Remplissage » + « Remplissage gainage » -> une seule prestation si leurs finitions ne se chevauchent pas
function mergeSimilar(list) {
  const out = [];
  for (const p of list) {
    const target = out.find((q) => {
      const [a, b] = [q.nom.toLowerCase(), p.nom.toLowerCase()];
      if (!(a.startsWith(b + ' ') || b.startsWith(a + ' '))) return false;
      const names = new Set(q.variantes.map((v) => v.nom));
      return p.variantes.every((v) => !names.has(v.nom));
    });
    if (target) {
      if (p.nom.length > target.nom.length) target.nom = p.nom;
      target.variantes.push(...p.variantes);
    } else out.push({ ...p, variantes: [...p.variantes] });
  }
  const order = FINITIONS.map(([n]) => n);
  out.forEach((p) => p.variantes.sort((x, y) => order.indexOf(x.nom) - order.indexOf(y.nom)));
  return out;
}

function clean(s) {
  return s.replace(/\s+/g, ' ').replace(/^[\s\-–—·.:]+|[\s\-–—·.:]+$/g, '').replace(/^./, (c) => c.toUpperCase());
}

function dedupe(list) {
  return [...new Set(list.map((n) => n.trim()))].slice(0, 6);
}
