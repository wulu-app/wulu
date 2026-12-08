// Lance un robot Apify et attend ses résultats (synchrone).
export async function runActor(actor, input, timeoutSecs = 50) {
  const token = process.env.APIFY_TOKEN;
  if (!token) throw new Error('APIFY_TOKEN manquant dans les variables Vercel');
  const id = actor.replace('/', '~');
  const url = `https://api.apify.com/v2/acts/${id}/run-sync-get-dataset-items?timeout=${timeoutSecs}&clean=true`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(input),
    cache: 'no-store',
  });
  if (!res.ok) {
    const text = await res.text().catch(() => '');
    throw new Error(`Apify ${actor} : ${res.status} ${text.slice(0, 200)}`);
  }
  return res.json();
}
