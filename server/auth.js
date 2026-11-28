import admin from 'firebase-admin';

const projectId = process.env.FIREBASE_PROJECT_ID;
if (!projectId) throw new Error('FIREBASE_PROJECT_ID is not set (see server/.env.example)');
// Verifying Google sign-in tokens only needs the project id, no service account key
admin.initializeApp({ projectId });

// Express middleware: any signed-in Google account may use the app.
// Each user only ever sees their own data (see req.user.uid in the routes).
export async function requireAuth(req, res, next) {
  const m = (req.headers.authorization || '').match(/^Bearer (.+)$/);
  if (!m) return res.status(401).json({ error: 'Please sign in.' });
  try {
    const token = await admin.auth().verifyIdToken(m[1]);
    req.user = { uid: token.uid, email: token.email };
    next();
  } catch (e) {
    // The reason shows in the Render logs, e.g. a wrong FIREBASE_PROJECT_ID ("incorrect aud claim")
    console.error('verifyIdToken failed:', e.code, '-', e.message);
    res.status(401).json({ error: 'Session expired. Please sign in again.', detail: e.code });
  }
}