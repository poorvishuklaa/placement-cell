import { Router } from 'express';
import { Alumni } from '../models/index.js';
import { authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { notFound } from '../utils/httpError.js';
import { alumniBody, idParam } from '../utils/schemas.js';

const router = Router();

// Everyone logged in can browse alumni (students use it to find mentors)
router.get('/', async (_req, res) => {
  const items = await Alumni.find().sort({ batch: -1, name: 1 });
  res.json({ items });
});

router.post('/', authorize('admin'), validate({ body: alumniBody }), async (req, res) => {
  res.status(201).json({ alumni: await Alumni.create(req.body) });
});

router.put('/:id', authorize('admin'), validate({ params: idParam, body: alumniBody }), async (req, res) => {
  const alumni = await Alumni.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!alumni) throw notFound('Alumni');
  res.json({ alumni });
});

router.delete('/:id', authorize('admin'), validate({ params: idParam }), async (req, res) => {
  const alumni = await Alumni.findByIdAndDelete(req.params.id);
  if (!alumni) throw notFound('Alumni');
  res.json({ message: 'Alumni deleted' });
});

export default router;
