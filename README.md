# Wulu

Ta page de réservation beauté, générée depuis Instagram en 60 secondes.

## Ce que ça fait
1. La pro colle son @, son profil ou un lien de post Instagram.
2. `/api/generate` appelle Apify : post → compte, profil (logo, bio, derniers posts), stories à la une.
3. Les highlights « Tarif » sont lus par Claude (si `ANTHROPIC_API_KEY` est défini), sinon les prestations sont devinées depuis les légendes.
4. L'aperçu s'affiche avec 4 styles, les prix modifiables et le bandeau « Publier · 9,99 €/mois ».

## Variables Vercel
- `APIFY_TOKEN` (obligatoire)
- `ANTHROPIC_API_KEY` (facultatif, lecture des tarifs)

## Lancer en local
```
npm install
npm run dev
```
