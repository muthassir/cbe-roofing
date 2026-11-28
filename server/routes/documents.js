import { Router } from 'express';
import Document from '../models/Document.js';

const r = Router();
const wrap = fn => (req, res, next) => fn(req, res).catch(next);
const pick = b => ({ kind: b.kind, no: b.no, name: b.name, date: b.date, total: b.total, fields: b.fields, items: b.items });
const notFound = () => Object.assign(new Error('Document not found'), { status: 404 });
const MAX_DOCS = 5000; // per user

// List this user's copies (optionally ?kind=qt|inv|mo), newest first
r.get('/', wrap(async (req, res) => {
  const q = { owner: req.user.uid };
  if (req.query.kind) q.kind = String(req.query.kind);
  res.json(await Document.find(q).sort({ updatedAt: -1 }).limit(1000).lean());
}));

// Next free number for a kind, e.g. { n: 8 } -> QT-008
r.get('/next/:kind', wrap(async (req, res) => {
  const docs = await Document.find({ owner: req.user.uid, kind: req.params.kind }).select('no').lean();
  const max = docs.reduce((m, d) => Math.max(m, parseInt(String(d.no).replace(/\D/g, ''), 10) || 0), 0);
  res.json({ n: max + 1 });
}));

r.get('/:id', wrap(async (req, res) => {
  const doc = await Document.findOne({ _id: req.params.id, owner: req.user.uid }).lean();
  if (!doc) throw notFound();
  res.json(doc);
}));

r.post('/', wrap(async (req, res) => {
  if ((await Document.countDocuments({ owner: req.user.uid })) >= MAX_DOCS)
    return res.status(400).json({ error: `Limit of ${MAX_DOCS} saved documents reached.` });
  res.status(201).json(await Document.create({ ...pick(req.body), owner: req.user.uid }));
}));

r.put('/:id', wrap(async (req, res) => {
  const doc = await Document.findOneAndUpdate({ _id: req.params.id, owner: req.user.uid }, pick(req.body), { new: true, runValidators: true });
  if (!doc) throw notFound();
  res.json(doc);
}));

r.delete('/:id', wrap(async (req, res) => {
  const doc = await Document.findOneAndDelete({ _id: req.params.id, owner: req.user.uid });
  if (!doc) throw notFound();
  res.json({ ok: true });
}));

// Delete all of this user's saved documents
r.delete('/', wrap(async (req, res) => {
  const { deletedCount } = await Document.deleteMany({ owner: req.user.uid });
  res.json({ ok: true, deletedCount });
}));

export default r;