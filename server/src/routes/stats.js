import { Router } from 'express';
import { z } from 'zod';
import { Student, Drive, Placement, Query } from '../models/index.js';
import { validate } from '../middleware/validate.js';

// Mounted behind authorize('admin', 'execom')
const router = Router();

/**
 * Dashboard analytics, computed with MongoDB aggregation pipelines
 * ($match, $group, $lookup, $unwind, $project, $sort).
 */
router.get('/', validate({ query: z.object({ batch: z.coerce.number().int().optional() }) }), async (req, res) => {
  const { batch } = req.validQuery;
  const studentMatch = { role: 'student', ...(batch && { batch }) };

  // Placement rows joined with the student who got the offer
  const offersWithStudent = [
    { $lookup: { from: 'users', localField: 'student', foreignField: '_id', as: 'student' } },
    { $unwind: '$student' },
    ...(batch ? [{ $match: { 'student.batch': batch } }] : []),
  ];

  const [totalStudents, placedAgg, ctcAgg, byBranch, byBatch, topRecruiters, upcomingDrives, openQueries, batches] = await Promise.all([
    Student.countDocuments(studentMatch),
    Placement.aggregate([...offersWithStudent, { $group: { _id: '$student._id' } }, { $count: 'count' }]),
    Placement.aggregate([
      ...offersWithStudent,
      { $group: { _id: null, avg: { $avg: '$ctc' }, max: { $max: '$ctc' }, offers: { $sum: 1 } } },
    ]),
    // Branch-wise: total students vs placed students
    Student.aggregate([
      { $match: studentMatch },
      { $lookup: { from: 'placements', localField: '_id', foreignField: 'student', as: 'offers' } },
      {
        $group: {
          _id: '$branch',
          total: { $sum: 1 },
          placed: { $sum: { $cond: [{ $gt: [{ $size: '$offers' }, 0] }, 1, 0] } },
        },
      },
      { $project: { _id: 0, branch: '$_id', total: 1, placed: 1 } },
      { $sort: { branch: 1 } },
    ]),
    // Year-wise placement report
    Placement.aggregate([
      ...offersWithStudent,
      {
        $group: {
          _id: '$student.batch',
          offers: { $sum: 1 },
          students: { $addToSet: '$student._id' },
          avgCtc: { $avg: '$ctc' },
          maxCtc: { $max: '$ctc' },
        },
      },
      { $project: { _id: 0, batch: '$_id', offers: 1, placed: { $size: '$students' }, avgCtc: { $round: ['$avgCtc', 2] }, maxCtc: 1 } },
      { $sort: { batch: 1 } },
    ]),
    Placement.aggregate([
      ...offersWithStudent,
      { $group: { _id: '$company', offers: { $sum: 1 }, maxCtc: { $max: '$ctc' } } },
      { $sort: { offers: -1, maxCtc: -1 } },
      { $limit: 8 },
      { $project: { _id: 0, company: '$_id', offers: 1, maxCtc: 1 } },
    ]),
    Drive.find({ driveDate: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) } })
      .sort({ driveDate: 1 })
      .limit(5)
      .select('company role driveDate ctc applicants'),
    Query.countDocuments({ 'answer.text': { $exists: false } }),
    Student.distinct('batch', { role: 'student' }),
  ]);

  const placedStudents = placedAgg[0]?.count ?? 0;
  res.json({
    totals: {
      students: totalStudents,
      placedStudents,
      placementRate: totalStudents ? Math.round((placedStudents / totalStudents) * 1000) / 10 : 0,
      offers: ctcAgg[0]?.offers ?? 0,
      avgCtc: ctcAgg[0] ? Math.round(ctcAgg[0].avg * 100) / 100 : 0,
      maxCtc: ctcAgg[0]?.max ?? 0,
      openQueries,
    },
    byBranch,
    byBatch,
    topRecruiters,
    upcomingDrives: upcomingDrives.map((d) => ({
      _id: d._id,
      company: d.company,
      role: d.role,
      driveDate: d.driveDate,
      ctc: d.ctc,
      applicantCount: d.applicants.length,
    })),
    batches: batches.sort((a, b) => b - a),
  });
});

export default router;
