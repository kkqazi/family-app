import { auth } from './fb.js';
/* Calls to our Cloudflare Worker (/api/...), signed with the Firebase sign-in token */
export async function api(path, opts = {}) {
  const u = auth.currentUser;
  const headers = { ...(opts.headers || {}) };
  if (u) headers.authorization = 'Bearer ' + (await u.getIdToken());
  const r = await fetch(path, { ...opts, headers });
  const ct = r.headers.get('content-type') || '';
  const body = ct.includes('json') ? await r.json() : null;
  if (!r.ok) throw Object.assign(new Error((body && body.error) || 'Request failed'), { status: r.status });
  return body;
}
export const apiJSON = (path, data) => api(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(data) });
