import { Router } from 'express';
import { Bill } from '../models/index.js';
import { validate } from '../middleware/validate.js';
import { notFound } from '../utils/httpError.js';
import { billBody, idParam } from '../utils/schemas.js';

// Mounted behind authorize('admin', 'execom')
const router = Router();

router.get('/', async (_req, res) => {
  const [items, totals] = await Promise.all([
    Bill.find().populate('createdBy', 'name role designation').sort({ date: -1 }),
    Bill.aggregate([{ $group: { _id: '$category', total: { $sum: '$amount' }, count: { $sum: 1 } } }, { $sort: { total: -1 } }]),
  ]);
  res.json({ items, byCategory: totals, total: totals.reduce((s, t) => s + t.total, 0) });
});

router.post('/', validate({ body: billBody }), async (req, res) => {
  const bill = await Bill.create({ ...req.body, createdBy: req.user._id });
  res.status(201).json({ bill });
});

router.delete('/:id', validate({ params: idParam }), async (req, res) => {
  const bill = await Bill.findByIdAndDelete(req.params.id);
  if (!bill) throw notFound('Bill');
  res.json({ message: 'Bill deleted' });
});

export default router;
