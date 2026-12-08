// Proxy limité aux serveurs d'images d'Instagram (pas un proxy ouvert).
const ALLOWED = /(\.cdninstagram\.com|\.fbcdn\.net)$/i;

export async function GET(req) {
  const raw = new URL(req.url).searchParams.get('u');
  let target;
  try {
    target = new URL(raw);
  } catch {
    return new Response('Lien invalide', { status: 400 });
  }
  if (target.protocol !== 'https:' || !ALLOWED.test(target.hostname)) {
    return new Response('Interdit', { status: 403 });
  }
  const upstream = await fetch(target, { headers: { 'User-Agent': 'Mozilla/5.0' } });
  if (!upstream.ok) return new Response('Image indisponible', { status: 502 });
  return new Response(upstream.body, {
    headers: {
      'Content-Type': upstream.headers.get('content-type') || 'image/jpeg',
      'Cache-Control': 'public, max-age=86400, s-maxage=86400',
    },
  });
}
