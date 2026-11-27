import { Router } from 'express';
import Document from '../models/Document.js';
import Settings from '../models/Settings.js';

const r = Router();
const wrap = fn => (req, res, next) => fn(req, res).catch(next);

// Download everything as one JSON file
r.get('/', wrap(async (_req, res) => {
  const [settings, documents] = await Promise.all([Settings.findOne({ key: 'main' }).lean(), Document.find().lean()]);
  res.json({ version: 1, exportedAt: new Date().toISOString(), settings: settings || {}, documents });
}));

// Replace everything with a backup file
r.post('/', wrap(async (req, res) => {
  const { settings, documents } = req.body || {};
  if (!settings || !Array.isArray(documents)) return res.status(400).json({ error: 'Not a valid backup file.' });
  await Document.deleteMany({});
  if (documents.length) await Document.insertMany(documents);
  const { company = {}, defaults = {}, theme = 'classic' } = settings;
  await Settings.findOneAndUpdate({ key: 'main' }, { $set: { company, defaults, theme } }, { upsert: true });
  res.json({ ok: true, documents: documents.length });
}));

export default r;
