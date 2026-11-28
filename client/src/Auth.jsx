import { useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signInWithRedirect, signOut } from 'firebase/auth';
import { auth, provider } from './firebase.js';
import App from './App.jsx';
import './login.css';

const GOOGLE = (
  <svg viewBox="0 0 48 48" width="20" height="20" aria-hidden="true">
    <path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z" />
    <path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.1 5.5c4.3-4 6.8-9.9 6.8-16.9z" />
    <path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.4 0 20.1 0 24s.9 7.6 2.6 10.8l7.9-6.1z" />
    <path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.1-5.5c-2 1.3-4.5 2.1-8.8 2.1-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z" />
  </svg>
);

function Login() {
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setErr(''); setBusy(true);
    try { await signInWithPopup(auth, provider); }
    catch (e) {
      if (['auth/popup-blocked', 'auth/operation-not-supported-in-this-environment'].includes(e.code)) return signInWithRedirect(auth, provider);
      if (!['auth/popup-closed-by-user', 'auth/cancelled-popup-request'].includes(e.code)) setErr(e.message);
    }
    setBusy(false);
  };
  return (
    <div className="login">
      <section className="card">
        <p className="eyebrow">Roofing &amp; construction</p>
        <h3>Roofing Workspace</h3>
        <p className="hint">Quotations, invoices and material orders. Sign in with your Google account to continue.</p>
        <button className="gbtn" onClick={go} disabled={busy}>{GOOGLE}{busy ? 'Signing in…' : 'Continue with Google'}</button>
        {err && <div className="msg">{err}</div>}
      </section>
    </div>
  );
}

export default function AuthGate() {
  const [user, setUser] = useState(undefined); // undefined = still checking
  useEffect(() => onAuthStateChanged(auth, setUser), []);
  const logout = async () => { localStorage.removeItem('rw-drafts-v1'); await signOut(auth); };
  if (user === undefined) return <p style={{ color: '#94a3b8', padding: 20 }}>Loading…</p>;
  return user ? <App user={user} onLogout={logout} /> : <Login />;
}