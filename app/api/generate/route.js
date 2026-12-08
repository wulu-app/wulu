import { runActor } from '../../../lib/apify';
import { parseInstagramInput, proxied } from '../../../lib/instagram';
import { readOffersFromImages, guessFromCaptions } from '../../../lib/prestations';
import { ficheInterne } from '../../../lib/fiches-internes';

export const maxDuration = 60;
export const dynamic = 'force-dynamic';

const TARIF = /tarif|prix|presta|carte|menu|price/i;
const AVANT_APRES = /avant|apr[eè]s|r[ée]sultat|before|after/i;

export async function POST(req) {
  try {
    const { link } = await req.json();
    const parsed = parseInstagramInput(link);
    if (!parsed) return err("Ce lien n'est pas reconnu. Colle ton @, ton profil ou un post Instagram.", 400);

    // 1. Lien de post : on retrouve le compte qui l'a publié.
    let username = parsed.username;
    let featured = null;
    if (parsed.kind === 'post') {
      const items = await runActor('apify/instagram-scraper', {
        directUrls: [parsed.url],
        resultsType: 'posts',
        resultsLimit: 1,
      });
      const post = items[0];
      if (!post?.ownerUsername) return err('Publication introuvable (compte privé ou lien expiré).', 404);
      username = post.ownerUsername;
      featured = { img: proxied(post.displayUrl), caption: post.caption || '' };
    }

    // 2. Profil + stories à la une, en parallèle.
    const [profiles, highlights] = await Promise.all([
      runActor('apify/instagram-profile-scraper', { usernames: [username] }),
      runActor('seemuapps/instagram-highlights-scraper', { usernames: [username], maxHighlightsPerUser: 8 }).catch(
        (e) => ({ error: e.message })
      ),
    ]);
    const p = profiles[0];
    if (!p) return err('Compte introuvable.', 404);
    if (p.private) return err('Ce compte est privé : importe tes photos depuis ta galerie.', 403);

    const posts = (p.latestPosts || [])
      .filter((x) => x.displayUrl)
      .map((x) => ({ img: proxied(x.displayUrl), caption: x.caption || '', likes: x.likesCount || 0 }));

    const rows = Array.isArray(highlights) ? highlights : [];
    const pick = (re) => rows.filter((h) => re.test(h.title || ''));
    const storyImgs = (list) =>
      list.flatMap((h) => (h.stories || []).map((s) => s.imageUrl).filter(Boolean));

    const tarifRaw = storyImgs(pick(TARIF));
    const avantApres = storyImgs(pick(AVANT_APRES)).slice(0, 12).map(proxied);

    // 3. Prestations : lecture IA des stories tarifs, sinon déduction depuis les légendes.
    let offers = ficheInterne(p.username);
    let source = 'interne';
    if (!offers) {
      offers = await readOffersFromImages(tarifRaw).catch(() => null);
      source = 'ia';
    }
    if (!offers) {
      offers = guessFromCaptions([...posts.map((x) => x.caption), ...rows.map((h) => h.title || ''), featured?.caption || '']);
      source = offers.prestations.length ? 'legendes' : 'aucune';
    }

    return Response.json({
      username: p.username,
      name: p.fullName || p.username,
      bio: p.biography || '',
      followers: p.followersCount || 0,
      logo: proxied(p.profilePicUrlHD || p.profilePicUrl),
      bookingUrl: p.externalUrl || null,
      featured,
      posts,
      avantApres,
      tarifImages: tarifRaw.map(proxied),
      highlightTitles: rows.map((h) => h.title).filter(Boolean),
      highlightsError: Array.isArray(highlights) ? null : highlights.error,
      prestations: offers.prestations,
      options: offers.options,
      notes: offers.notes,
      prestationsSource: source,
    });
  } catch (e) {
    return err(e.message || 'Erreur inconnue', 500);
  }
}

function err(message, status) {
  return Response.json({ error: message }, { status });
}
