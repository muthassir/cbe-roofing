import admin from 'firebase-admin';

const projectId = process.env.FIREBASE_PROJECT_ID;
if (!projectId) throw new Error('FIREBASE_PROJECT_ID is not set (see server/.env.example)');
// Verifying Google sign-in tokens only needs the project id, no service account key
admin.initializeApp({ projectId });

const allowed = () => (process.env.ALLOWED_EMAILS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);

// Express middleware: requires "Authorization: Bearer <Firebase ID token>" from an allowed email
export async function requireAuth(req, res, next) {
  const m = (req.headers.authorization || '').match(/^Bearer (.+)$/);
  if (!m) return res.status(401).json({ error: 'Please sign in.' });
  let token;
  try { token = await admin.auth().verifyIdToken(m[1]); }
  catch (e) {
    // The reason shows in the Render logs, e.g. a wrong FIREBASE_PROJECT_ID ("incorrect aud claim")
    console.error('verifyIdToken failed:', e.code, '-', e.message);
    return res.status(401).json({ error: 'Session expired. Please sign in again.', detail: e.code });
  }
  const list = allowed();
  if (!list.length) return res.status(403).json({ error: 'Server is not set up: add ALLOWED_EMAILS on the server.' });
  if (!token.email_verified || !list.includes(String(token.email).toLowerCase()))
    return res.status(403).json({ error: 'This Google account is not allowed to use this app.' });
  req.user = { uid: token.uid, email: token.email };
  next();
}import admin from 'firebase-admin';

const projectId = process.env.FIREBASE_PROJECT_ID;
if (!projectId) throw new Error('FIREBASE_PROJECT_ID is not set (see server/.env.example)');
// Verifying Google sign-in tokens only needs the project id, no service account key
admin.initializeApp({ projectId });

const allowed = () => (process.env.ALLOWED_EMAILS || '').split(',').map(s => s.trim().toLowerCase()).filter(Boolean);

// Express middleware: requires "Authorization: Bearer <Firebase ID token>" from an allowed email
export async function requireAuth(req, res, next) {
  const m = (req.headers.authorization || '').match(/^Bearer (.+)$/);
  if (!m) return res.status(401).json({ error: 'Please sign in.' });
  let token;
  try { token = await admin.auth().verifyIdToken(m[1]); }
  catch (e) {
    // The reason shows in the Render logs, e.g. a wrong FIREBASE_PROJECT_ID ("incorrect aud claim")
    console.error('verifyIdToken failed:', e.code, '-', e.message);
    return res.status(401).json({ error: 'Session expired. Please sign in again.', detail: e.code });
  }
  const list = allowed();
  if (!list.length) return res.status(403).json({ error: 'Server is not set up: add ALLOWED_EMAILS on the server.' });
  if (!token.email_verified || !list.includes(String(token.email).toLowerCase()))
    return res.status(403).json({ error: 'This Google account is not allowed to use this app.' });
  req.user = { uid: token.uid, email: token.email };
  next();
}
