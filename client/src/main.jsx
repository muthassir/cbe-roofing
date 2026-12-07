import React from 'react';
import { createRoot } from 'react-dom/client';
import AuthGate from './Auth.jsx';
import './styles.css';
import './navbar.css';

// Apply the saved theme before the first paint so the loading screen matches
document.documentElement.dataset.theme = localStorage.getItem('rw-theme') || 'classic';

createRoot(document.getElementById('root')).render(<AuthGate />);