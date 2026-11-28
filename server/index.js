import 'dotenv/config';
import path from 'path';
import { fileURLToPath } from 'url';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import documents from './routes/documents.js';
import settings from './routes/settings.js';
import backup from './routes/backup.js';
import { requireAuth } from './auth.js';

const app = express();
const origins = (process.env.CLIENT_ORIGIN || '').split(',').map(s => s.trim()).filter(Boolean);
app.use(cors({ origin: origins.length ? origins : true }));
app.use(express.json({ limit: '10mb' })); // logos / signatures are sent as base64

app.get('/api/health', (_req, res) => res.json({ ok: true }));
// Every data route needs a valid Firebase login from an allowed Google account
app.use('/api/documents', requireAuth, documents);
app.use('/api/settings', requireAuth, settings);
app.use('/api/backup', requireAuth, backup);

// In production the API also serves the built React app (client/dist)
const dist = path.join(path.dirname(fileURLToPath(import.meta.url)), '../../client/dist');
app.use(express.static(dist));
app.get('*', (req, res, next) =>
  req.path.startsWith('/api') ? next() : res.sendFile(path.join(dist, 'index.html'), err => err && next())
);

app.use((err, _req, res, _next) => {
  if (err.code === 11000) return res.status(409).json({ error: 'This document number already exists.' });
  if (err.name === 'CastError' || err.name === 'ValidationError') return res.status(400).json({ error: err.message });
  console.error(err);
  res.status(err.status || 500).json({ error: err.message || 'Server error' });
});

const { MONGODB_URI = 'mongodb://127.0.0.1:27017/roofing_workspace', PORT = 5000 } = process.env;
mongoose
  .connect(MONGODB_URI)
  .then(() => app.listen(PORT, () => console.log(`API running on http://localhost:${PORT}`)))
  .catch(e => { console.error('MongoDB connection failed:', e.message); process.exit(1); });