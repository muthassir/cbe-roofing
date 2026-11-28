import { Router } from 'express';
import Settings from '../models/Settings.js';

const r = Router();
const wrap = fn => (req, res, next) => fn(req, res).catch(next);
const shape = s => ({ company: s?.company || {}, defaults: s?.defaults || {}, theme: s?.theme || 'classic' });

r.get('/', wrap(async (req, res) => {
  res.json(shape(await Settings.findOne({ owner: req.user.uid }).lean()));
}));

// Partial update: send any of { company, defaults, theme }
r.put('/', wrap(async (req, res) => {
  const { company, defaults, theme } = req.body || {};
  const $set = {};
  if (company && typeof company === 'object') $set.company = company;
  if (defaults && typeof defaults === 'object') $set.defaults = defaults;
  if (['classic', 'dark', 'light'].includes(theme)) $set.theme = theme;
  const s = await Settings.findOneAndUpdate({ owner: req.user.uid }, { $set }, { upsert: true, new: true, setDefaultsOnInsert: true, runValidators: true }).lean();
  res.json(shape(s));
}));

export default r;