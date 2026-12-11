import { Router } from 'express';
import { Execom } from '../models/index.js';
import { validate } from '../middleware/validate.js';
import { notFound } from '../utils/httpError.js';
import { execomBody, idParam } from '../utils/schemas.js';

// Mounted behind authorize('admin')
const router = Router();

router.get('/', async (_req, res) => {
  res.json({ items: await Execom.find().sort({ createdAt: 1 }) });
});

router.post('/', validate({ body: execomBody }), async (req, res) => {
  res.status(201).json({ member: await Execom.create(req.body) });
});

router.delete('/:id', validate({ params: idParam }), async (req, res) => {
  const member = await Execom.findByIdAndDelete(req.params.id);
  if (!member) throw notFound('Member');
  res.json({ message: 'Member removed' });
});

export default router;
