import { Router } from 'express';
import { z } from 'zod';
import bcrypt from 'bcryptjs';
import { Student, Drive, Placement, BRANCHES } from '../models/index.js';
import { authorize } from '../middleware/auth.js';
import { validate } from '../middleware/validate.js';
import { notFound } from '../utils/httpError.js';
import { sendMail } from '../utils/mailer.js';
import { generateTempPassword } from '../utils/password.js';
import { toCsv } from '../utils/csv.js';
import { idParam, pagination, studentCreate, studentAdminUpdate, studentProfileUpdate } from '../utils/schemas.js';

const router = Router();

const welcomeMail = (student, tempPassword) => ({
  to: student.email,
  subject: 'Your Placement Cell account is ready',
  text: `Hi ${student.name},\n\nYour Placement Cell account has been created.\n\nLogin ID: ${student.registerNumber} (or ${student.email})\nTemporary password: ${tempPassword}\n\nYou will be asked to change this password after your first login.\n\n- Placement Cell`,
});

/* ---------- Student self-service ---------- */

router.get('/me', authorize('student'), async (req, res) => {
  const placements = await Placement.find({ student: req.user._id }).sort({ offerDate: -1 });
  res.json({ student: req.user, placements });
});

router.patch('/me', authorize('student'), validate({ body: studentProfileUpdate }), async (req, res) => {
  req.user.set(req.body);
  await req.user.save();
  res.json({ student: req.user });
});

/* ---------- Staff (admin + execom) ---------- */

const listQuery = pagination.extend({
  branch: z.enum(BRANCHES).optional(),
  batch: z.coerce.number().int().optional(),
  placed: z.enum(['true', 'false']).optional(),
  format: z.enum(['json', 'csv']).default('json'),
});

/**
 * Student directory. Uses an aggregation pipeline with $lookup so each student
 * row also carries their placement summary, and $facet for pagination + total.
 */
router.get('/', authorize('admin', 'execom'), validate({ query: listQuery }), async (req, res) => {
  const { page, limit, search, branch, batch, placed, format } = req.validQuery;

  const match = { role: 'student' };
  if (branch) match.branch = branch;
  if (batch) match.batch = batch;
  if (search) {
    const rx = new RegExp(search.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
    match.$or = [{ name: rx }, { email: rx }, { registerNumber: rx }];
  }

  const pipeline = [
    { $match: match },
    { $lookup: { from: 'placements', localField: '_id', foreignField: 'student', as: 'offers' } },
    {
      $addFields: {
        offerCount: { $size: '$offers' },
        bestCtc: { $max: '$offers.ctc' },
        companies: '$offers.company',
      },
    },
    ...(placed ? [{ $match: { offerCount: placed === 'true' ? { $gt: 0 } : 0 } }] : []),
    { $project: { password: 0, offers: 0, __v: 0 } },
    { $sort: { batch: -1, registerNumber: 1 } },
  ];

  if (format === 'csv') {
    const rows = await Student.aggregate(pipeline);
    res.type('text/csv').attachment('students.csv');
    return res.send(
      toCsv(rows, [
        { label: 'Register No', value: (r) => r.registerNumber },
        { label: 'Name', value: (r) => r.name },
        { label: 'Email', value: (r) => r.email },
        { label: 'Branch', value: (r) => r.branch },
        { label: 'Batch', value: (r) => r.batch },
        { label: 'CGPA', value: (r) => r.cgpa },
        { label: 'Backlogs', value: (r) => r.backlogs },
        { label: 'Offers', value: (r) => r.offerCount },
        { label: 'Best CTC (LPA)', value: (r) => r.bestCtc },
        { label: 'Companies', value: (r) => r.companies.join('; ') },
      ]),
    );
  }

  const [result] = await Student.aggregate([
    ...pipeline,
    { $facet: { items: [{ $skip: (page - 1) * limit }, { $limit: limit }], total: [{ $count: 'count' }] } },
  ]);
  res.json({ items: result.items, total: result.total[0]?.count ?? 0, page, limit });
});

router.get('/:id', authorize('admin', 'execom'), validate({ params: idParam }), async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) throw notFound('Student');
  const [placements, drives] = await Promise.all([
    Placement.find({ student: student._id }).sort({ offerDate: -1 }),
    Drive.find({ applicants: student._id }).select('company role driveDate ctc').sort({ driveDate: -1 }),
  ]);
  res.json({ student, placements, drives });
});

/* ---------- Admin only ---------- */

router.post('/', authorize('admin'), validate({ body: studentCreate }), async (req, res) => {
  const tempPassword = generateTempPassword();
  const student = await Student.create({ ...req.body, password: tempPassword, mustChangePassword: true });
  const mail = await sendMail(welcomeMail(student, tempPassword));
  // If no SMTP is configured the admin gets the password once to share manually
  res.status(201).json({ student, ...(!mail.delivered && { tempPassword }) });
});

/**
 * Bulk import (the client parses a CSV and posts rows). insertMany with
 * ordered:false keeps going past duplicates and reports which rows failed.
 */
router.post(
  '/bulk',
  authorize('admin'),
  validate({ body: z.object({ students: z.array(z.unknown()).min(1).max(1000) }) }),
  async (req, res) => {
    const valid = [];
    const errors = [];
    req.body.students.forEach((row, i) => {
      const parsed = studentCreate.safeParse(row);
      if (parsed.success) valid.push({ row: i + 1, data: parsed.data, tempPassword: generateTempPassword() });
      else errors.push({ row: i + 1, message: parsed.error.issues.map((x) => `${x.path.join('.')}: ${x.message}`).join(', ') });
    });

    // Hash passwords up front because insertMany skips save middleware
    const docs = await Promise.all(
      valid.map(async (v) => new Student({ ...v.data, password: await bcrypt.hash(v.tempPassword, 10), mustChangePassword: true })),
    );

    let inserted = [];
    try {
      inserted = await Student.insertMany(docs, { ordered: false });
    } catch (err) {
      inserted = err.insertedDocs ?? [];
      for (const we of err.writeErrors ?? []) {
        const v = valid[we.index];
        const msg = we.errmsg ?? we.err?.errmsg ?? '';
        const field = msg.includes('registerNumber') ? 'register number' : msg.includes('email') ? 'email' : 'record';
        errors.push({ row: v?.row, message: `A student with this ${field} already exists` });
      }
      if (!err.writeErrors) throw err;
    }

    const insertedIds = new Set(inserted.map((d) => d._id.toString()));
    const created = valid.filter((v, i) => insertedIds.has(docs[i]._id.toString()));
    let delivered = false;
    for (const c of created) {
      const r = await sendMail(welcomeMail({ ...c.data, registerNumber: c.data.registerNumber.toUpperCase() }, c.tempPassword));
      delivered = r.delivered;
    }

    res.status(201).json({
      created: created.length,
      failed: errors.sort((a, b) => a.row - b.row),
      ...(!delivered &&
        created.length && {
          credentials: created.map((c) => ({ registerNumber: c.data.registerNumber.toUpperCase(), email: c.data.email, tempPassword: c.tempPassword })),
        }),
    });
  },
);

router.patch('/:id', authorize('admin'), validate({ params: idParam, body: studentAdminUpdate }), async (req, res) => {
  const student = await Student.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!student) throw notFound('Student');
  res.json({ student });
});

router.post('/:id/reset-password', authorize('admin'), validate({ params: idParam }), async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) throw notFound('Student');
  const tempPassword = generateTempPassword();
  student.password = tempPassword;
  student.mustChangePassword = true;
  await student.save();
  const mail = await sendMail({
    to: student.email,
    subject: 'Your Placement Cell password was reset',
    text: `Hi ${student.name},\n\nYour new temporary password is: ${tempPassword}\n\n- Placement Cell`,
  });
  res.json({ message: 'Password reset', ...(!mail.delivered && { tempPassword }) });
});

router.delete('/:id', authorize('admin'), validate({ params: idParam }), async (req, res) => {
  const student = await Student.findByIdAndDelete(req.params.id);
  if (!student) throw notFound('Student');
  // Keep related collections consistent
  await Promise.all([
    Placement.deleteMany({ student: student._id }),
    Drive.updateMany({ applicants: student._id }, { $pull: { applicants: student._id } }),
  ]);
  res.json({ message: 'Student deleted' });
});

export default router;
