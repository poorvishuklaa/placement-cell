import { Router } from 'express';
import { z } from 'zod';
import { Drive } from '../models/index.js';
import { authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { HttpError, notFound } from '../utils/httpError.js';
import { toCsv } from '../utils/csv.js';
import { driveBody, idParam, pagination } from '../utils/schemas.js';

const router = Router();

const listQuery = pagination.extend({
  status: z.enum(['upcoming', 'past', 'all']).default('all'),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

/** Shape a drive for the current user: students see eligibility + whether they applied. */
function present(drive, user) {
  const obj = drive.toJSON();
  obj.applicantCount = drive.applicants.length;
  obj.isOpen = drive.lastDateToApply >= startOfToday();
  if (user.role === 'student') {
    obj.hasApplied = drive.applicants.some((id) => id.equals(user._id));
    obj.eligibilityGaps = drive.eligibilityGaps(user);
    obj.isEligible = obj.eligibilityGaps.length === 0;
    delete obj.applicants;
  }
  return obj;
}

router.get('/', validate({ query: listQuery }), async (req, res) => {
  const { page, limit, search, status } = req.validQuery;
  const filter = {};
  if (status === 'upcoming') filter.driveDate = { $gte: startOfToday() };
  if (status === 'past') filter.driveDate = { $lt: startOfToday() };
  if (search) filter.$text = { $search: search };

  const [items, total] = await Promise.all([
    Drive.find(filter)
      .sort(status === 'upcoming' ? { driveDate: 1 } : { driveDate: -1 })
      .skip((page - 1) * limit)
      .limit(limit),
    Drive.countDocuments(filter),
  ]);
  res.json({ items: items.map((d) => present(d, req.user)), total, page, limit });
});

router.get('/:id', validate({ params: idParam }), async (req, res) => {
  const drive = await Drive.findById(req.params.id);
  if (!drive) throw notFound('Drive');
  res.json({ drive: present(drive, req.user) });
});

/* ---------- Student actions ---------- */

router.post('/:id/apply', authorize('student'), validate({ params: idParam }), async (req, res) => {
  const drive = await Drive.findById(req.params.id);
  if (!drive) throw notFound('Drive');
  if (drive.lastDateToApply < startOfToday()) throw new HttpError(400, 'Applications for this drive are closed');
  const gaps = drive.eligibilityGaps(req.user);
  if (gaps.length) throw new HttpError(403, `You are not eligible: ${gaps.join(', ')}`);
  // $addToSet is atomic and makes applying idempotent
  await Drive.updateOne({ _id: drive._id }, { $addToSet: { applicants: req.user._id } });
  res.json({ message: `Applied to ${drive.company}` });
});

router.delete('/:id/apply', authorize('student'), validate({ params: idParam }), async (req, res) => {
  const drive = await Drive.findById(req.params.id);
  if (!drive) throw notFound('Drive');
  if (drive.lastDateToApply < startOfToday()) throw new HttpError(400, 'You can no longer withdraw from this drive');
  await Drive.updateOne({ _id: drive._id }, { $pull: { applicants: req.user._id } });
  res.json({ message: 'Application withdrawn' });
});

/* ---------- Staff ---------- */

router.get('/:id/applicants', authorize('admin', 'execom'), validate({ params: idParam, query: z.object({ format: z.enum(['json', 'csv']).default('json') }) }), async (req, res) => {
  const drive = await Drive.findById(req.params.id).populate({
    path: 'applicants',
    select: 'name email registerNumber branch batch cgpa backlogs phone resumeUrl',
    options: { sort: { registerNumber: 1 } },
  });
  if (!drive) throw notFound('Drive');

  if (req.validQuery.format === 'csv') {
    res.type('text/csv').attachment(`${drive.company}-applicants.csv`.replace(/\s+/g, '-'));
    return res.send(
      toCsv(drive.applicants, [
        { label: 'Register No', value: (s) => s.registerNumber },
        { label: 'Name', value: (s) => s.name },
        { label: 'Email', value: (s) => s.email },
        { label: 'Phone', value: (s) => s.phone },
        { label: 'Branch', value: (s) => s.branch },
        { label: 'Batch', value: (s) => s.batch },
        { label: 'CGPA', value: (s) => s.cgpa },
        { label: 'Backlogs', value: (s) => s.backlogs },
        { label: 'Resume', value: (s) => s.resumeUrl },
      ]),
    );
  }
  res.json({ drive: { _id: drive._id, company: drive.company, role: drive.role }, applicants: drive.applicants });
});

router.post('/', authorize('admin'), validate({ body: driveBody }), async (req, res) => {
  const drive = await Drive.create({ ...req.body, createdBy: req.user._id });
  res.status(201).json({ drive: present(drive, req.user) });
});

router.put('/:id', authorize('admin'), validate({ params: idParam, body: driveBody }), async (req, res) => {
  const drive = await Drive.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!drive) throw notFound('Drive');
  res.json({ drive: present(drive, req.user) });
});

router.delete('/:id', authorize('admin'), validate({ params: idParam }), async (req, res) => {
  const drive = await Drive.findByIdAndDelete(req.params.id);
  if (!drive) throw notFound('Drive');
  res.json({ message: 'Drive deleted' });
});

export default router;
