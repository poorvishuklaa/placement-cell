import { Router } from 'express';
import { z } from 'zod';
import { Placement } from '../models/index.js';
import { authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { HttpError, notFound } from '../utils/httpError.js';
import { toCsv } from '../utils/csv.js';
import { idParam, placementBody } from '../utils/schemas.js';

const router = Router();

/* Students report their own offers */
router.post('/', authorize('student'), validate({ body: placementBody }), async (req, res) => {
  const placement = await Placement.create({ ...req.body, student: req.user._id, verified: false });
  res.status(201).json({ placement });
});

router.delete('/:id', authorize('student', 'admin'), validate({ params: idParam }), async (req, res) => {
  const placement = await Placement.findById(req.params.id);
  if (!placement) throw notFound('Placement');
  if (req.user.role === 'student') {
    if (!placement.student.equals(req.user._id)) throw new HttpError(403, 'Not your placement record');
    if (placement.verified) throw new HttpError(400, 'Verified offers can only be removed by the admin');
  }
  await placement.deleteOne();
  res.json({ message: 'Placement removed' });
});

/* Staff views */
const listQuery = z.object({
  batch: z.coerce.number().int().optional(),
  verified: z.enum(['true', 'false']).optional(),
  format: z.enum(['json', 'csv']).default('json'),
});

router.get('/', authorize('admin', 'execom'), validate({ query: listQuery }), async (req, res) => {
  const { batch, verified, format } = req.validQuery;
  const filter = {};
  if (verified) filter.verified = verified === 'true';

  let items = await Placement.find(filter)
    .populate('student', 'name email registerNumber branch batch')
    .sort({ offerDate: -1 })
    .lean();
  items = items.filter((p) => p.student && (!batch || p.student.batch === batch));

  if (format === 'csv') {
    res.type('text/csv').attachment('placements.csv');
    return res.send(
      toCsv(items, [
        { label: 'Register No', value: (p) => p.student.registerNumber },
        { label: 'Name', value: (p) => p.student.name },
        { label: 'Branch', value: (p) => p.student.branch },
        { label: 'Batch', value: (p) => p.student.batch },
        { label: 'Company', value: (p) => p.company },
        { label: 'Role', value: (p) => p.role },
        { label: 'CTC (LPA)', value: (p) => p.ctc },
        { label: 'Offer date', value: (p) => p.offerDate },
        { label: 'Verified', value: (p) => (p.verified ? 'Yes' : 'No') },
      ]),
    );
  }
  res.json({ items });
});

router.patch(
  '/:id/verify',
  authorize('admin'),
  validate({ params: idParam, body: z.object({ verified: z.boolean() }) }),
  async (req, res) => {
    const placement = await Placement.findByIdAndUpdate(req.params.id, { verified: req.body.verified }, { new: true });
    if (!placement) throw notFound('Placement');
    res.json({ placement });
  },
);

export default router;
