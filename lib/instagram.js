// Reconnaît ce que la pro colle : @compte, nom de compte, lien de profil, lien de post ou de reel.
export function parseInstagramInput(raw) {
  const s = (raw || '').trim();
  if (!s) return null;
  if (s.startsWith('@')) return profile(s.slice(1));
  if (/^[A-Za-z0-9._]{1,30}$/.test(s)) return profile(s);

  let u;
  try {
    u = new URL(/^https?:\/\//i.test(s) ? s : 'https://' + s);
  } catch {
    return null;
  }
  if (!/(^|\.)instagram\.com$/i.test(u.hostname)) return null;

  const parts = u.pathname.split('/').filter(Boolean);
  const first = (parts[0] || '').toLowerCase();
  if (['p', 'reel', 'reels', 'tv'].includes(first) && parts[1]) {
    const kind = first === 'reels' ? 'reel' : first;
    return { kind: 'post', url: `https://www.instagram.com/${kind}/${parts[1]}/` };
  }
  if (first === 'stories' && parts[1] && parts[1] !== 'highlights') return profile(parts[1]);
  if (parts[0] && !['explore', 'stories', 'accounts', 'direct'].includes(first)) return profile(parts[0]);
  return null;
}

function profile(name) {
  const username = name.replace(/\/$/, '').toLowerCase();
  if (!/^[a-z0-9._]{1,30}$/.test(username)) return null;
  return { kind: 'profile', username };
}

// Les images Instagram passent par notre proxy (/api/img) : liens qui expirent, blocages navigateur.
export function proxied(url) {
  return url ? '/api/img?u=' + encodeURIComponent(url) : null;
}
