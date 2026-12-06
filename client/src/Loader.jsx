import { useEffect, useState } from 'react';
import './loader.css';

// Small inline spinner (buttons, status lines)
export const Spinner = ({ size = 16 }) => <span className="spin" style={{ width: size, height: size }} aria-hidden="true" />;

// Full-screen loading state. slowHint appears if loading takes longer than 5 seconds.
export default function Loader({ label = 'Loading…', slowHint }) {
  const [slow, setSlow] = useState(false);
  useEffect(() => {
    if (!slowHint) return;
    const t = setTimeout(() => setSlow(true), 5000);
    return () => clearTimeout(t);
  }, [slowHint]);
  return (
    <div className="loader" role="status" aria-live="polite">
      <div className="loader-ring">
        <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M3 11l9-7 9 7M5 10v10h14V10M10 20v-5h4v5" />
        </svg>
      </div>
      <h1>Roofing Workspace</h1>
      <p>{label}</p>
      {slow && <small>{slowHint}</small>}
    </div>
  );
}