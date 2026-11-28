import { Router } from 'express';
import Document from '../models/Document.js';
import Settings from '../models/Settings.js';

const r = Router();
const wrap = fn => (req, res, next) => fn(req, res).catch(next);

// Download this user's data as one JSON file
r.get('/', wrap(async (req, res) => {
  const owner = req.user.uid;
  const [settings, documents] = await Promise.all([Settings.findOne({ owner }).lean(), Document.find({ owner }).lean()]);
  res.json({ version: 1, exportedAt: new Date().toISOString(), settings: settings || {}, documents });
}));

// Replace this user's data with a backup file
r.post('/', wrap(async (req, res) => {
  const owner = req.user.uid;
  const { settings, documents } = req.body || {};
  if (!settings || !Array.isArray(documents)) return res.status(400).json({ error: 'Not a valid backup file.' });
  await Document.deleteMany({ owner });
  // ids and owner are reassigned, so a backup from any account can be restored
  const clean = documents.map(({ _id, __v, createdAt, updatedAt, owner: _o, ...d }) => ({ ...d, owner }));
  if (clean.length) await Document.insertMany(clean);
  const { company = {}, defaults = {}, theme = 'classic' } = settings;
  await Settings.findOneAndUpdate({ owner }, { $set: { company, defaults, theme } }, { upsert: true });
  res.json({ ok: true, documents: clean.length });
}));

export default r;