// Offres saisies EN INTERNE par l'équipe Wulu à partir des stories « Tarif » de chaque pro.
// Clé = nom d'utilisateur Instagram. Ces fiches passent avant toute lecture automatique.

const v = (unie, french, art) => [
  { nom: 'Couleur unie', prix: unie, surDevis: false },
  { nom: 'French', prix: french, surDevis: false },
  { nom: 'Nail art', prix: art, surDevis: false },
];

export const FICHES = {
  lyma_lille: {
    luLe: '2026-12-08',
    prestations: [
      { nom: 'Gel X (pose américaine)', categorie: 'Poses', duree: null, variantes: v(35, 40, 45) },
      { nom: 'Demi capsule', categorie: 'Poses', duree: null, variantes: v(40, 45, 50) },
      { nom: 'Gainage', categorie: 'Poses', duree: null, variantes: v(35, 40, 45) },
      { nom: 'Remplissage gainage', categorie: 'Entretien', duree: null, variantes: v(45, 50, 55) },
      { nom: 'Semi-permanent', categorie: 'Semi-permanent', duree: null, variantes: v(25, 30, 35) },
      { nom: 'Nail art élaboré', categorie: 'Nail art', duree: null, variantes: [{ nom: 'Sur devis', prix: null, surDevis: true }] },
    ],
    options: [
      { nom: 'Dépose gel X (pose américaine)', prix: 15 },
      { nom: 'Dépose demi capsule', prix: 15 },
      { nom: 'Dépose gainage', prix: 13 },
      { nom: 'Dépose semi-permanent', prix: 13 },
    ],
    notes: ["Pas de dépose extérieure : réaliser la dépose au préalable dans un autre salon."],
  },
};

export function ficheInterne(username) {
  return FICHES[(username || '').toLowerCase()] || null;
}
