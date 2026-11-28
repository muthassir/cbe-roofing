import { auth } from './firebase.js';

// Local dev: Vite proxies /api to localhost:5000.
// Deployed (Netlify): call the Render API directly.
const BASE =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.PROD ? 'https://cbe-roofing.onrender.com/api' : '/api');

async function req(method, path, body) {
  const token = await auth.currentUser?.getIdToken(); // refreshed automatically when expired
  const headers = {};
  if (body) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;
  const r = await fetch(BASE + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error((j.error || r.statusText) + (j.reason ? `\n\nReason: ${j.reason}` : '')), { status: r.status });
  return j;
}

export const api = {
  get: p => req('GET', p),
  post: (p, b) => req('POST', p, b),
  put: (p, b) => req('PUT', p, b),
  del: p => req('DELETE', p)
};