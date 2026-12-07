import { Router } from 'express';
import HsnCode from '../models/HsnCode.js';

const r = Router();
const wrap = fn => (req, res, next) => fn(req, res).catch(next);
const MAX = 2000; // per user
const rate = v => (v === null || v === undefined || v === '' || Number.isNaN(Number(v)) ? null : Math.min(100, Math.max(0, Number(v))));
const pick = b => ({ type: b.type === 'SAC' ? 'SAC' : 'HSN', code: String(b.code || '').trim(), description: String(b.description || '').trim(), gstRate: rate(b.gstRate) });
const list = owner => HsnCode.find({ owner }).sort({ code: 1 }).lean();
const bad = msg => Object.assign(new Error(msg), { status: 400 });

r.get('/', wrap(async (req, res) => res.json(await list(req.user.uid))));

r.post('/', wrap(async (req, res) => {
  const body = pick(req.body);
  if (!body.code) throw bad('Enter the code.');
  if ((await HsnCode.countDocuments({ owner: req.user.uid })) >= MAX) throw bad(`Limit of ${MAX} codes reached.`);
  res.status(201).json(await HsnCode.create({ ...body, owner: req.user.uid }));
}));

// Add several codes at once (existing codes are left untouched). Returns the full list.
r.post('/bulk', wrap(async (req, res) => {
  const items = (Array.isArray(req.body?.items) ? req.body.items : []).slice(0, 200).map(pick).filter(i => i.code);
  if (items.length) {
    await HsnCode.bulkWrite(items.map(i => ({ updateOne: { filter: { owner: req.user.uid, code: i.code }, update: { $setOnInsert: { ...i, owner: req.user.uid } }, upsert: true } })), { ordered: false });
  }
  res.json(await list(req.user.uid));
}));

r.put('/:id', wrap(async (req, res) => {
  const body = pick(req.body);
  if (!body.code) throw bad('Enter the code.');
  const doc = await HsnCode.findOneAndUpdate({ _id: req.params.id, owner: req.user.uid }, body, { new: true, runValidators: true });
  if (!doc) throw Object.assign(new Error('Code not found'), { status: 404 });
  res.json(doc);
}));

r.delete('/:id', wrap(async (req, res) => {
  const doc = await HsnCode.findOneAndDelete({ _id: req.params.id, owner: req.user.uid });
  if (!doc) throw Object.assign(new Error('Code not found'), { status: 404 });
  res.json({ ok: true });
}));

export default r;