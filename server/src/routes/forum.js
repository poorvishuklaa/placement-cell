import { Router } from 'express';
import { z } from 'zod';
import { Query } from '../models/index.js';
import { authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { HttpError, notFound } from '../utils/httpError.js';
import { idParam } from '../utils/schemas.js';

const router = Router();
const questionBody = z.object({ question: z.string().trim().min(10).max(500) });

const populate = [
  { path: 'askedBy', select: 'name branch batch' },
  { path: 'answer.answeredBy', select: 'name role designation' },
];

router.get('/', validate({ query: z.object({ unanswered: z.enum(['true', 'false']).optional() }) }), async (req, res) => {
  const filter = req.validQuery.unanswered === 'true' ? { 'answer.text': { $exists: false } } : {};
  const items = await Query.find(filter).populate(populate).sort({ createdAt: -1 }).limit(200);
  res.json({ items });
});

router.post('/', authorize('student'), validate({ body: questionBody }), async (req, res) => {
  const query = await Query.create({ question: req.body.question, askedBy: req.user._id });
  await query.populate(populate);
  res.status(201).json({ query });
});

router.patch('/:id', authorize('student'), validate({ params: idParam, body: questionBody }), async (req, res) => {
  const query = await Query.findById(req.params.id);
  if (!query) throw notFound('Question');
  if (!query.askedBy.equals(req.user._id)) throw new HttpError(403, 'You can only edit your own questions');
  if (query.answer?.text) throw new HttpError(400, 'Answered questions cannot be edited');
  query.question = req.body.question;
  await query.save();
  await query.populate(populate);
  res.json({ query });
});

router.post(
  '/:id/answer',
  authorize('admin', 'execom'),
  validate({ params: idParam, body: z.object({ answer: z.string().trim().min(2).max(2000) }) }),
  async (req, res) => {
    const query = await Query.findByIdAndUpdate(
      req.params.id,
      { answer: { text: req.body.answer, answeredBy: req.user._id, answeredAt: new Date() } },
      { new: true },
    ).populate(populate);
    if (!query) throw notFound('Question');
    res.json({ query });
  },
);

router.delete('/:id', validate({ params: idParam }), async (req, res) => {
  const query = await Query.findById(req.params.id);
  if (!query) throw notFound('Question');
  const isOwner = query.askedBy.equals(req.user._id) && !query.answer?.text;
  if (req.user.role === 'student' && !isOwner) throw new HttpError(403, 'You cannot delete this question');
  await query.deleteOne();
  res.json({ message: 'Question deleted' });
});

export default router;
