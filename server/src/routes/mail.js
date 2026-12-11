import { Router } from 'express';
import { Student, Drive } from '../models/index.js';
import { validate } from '../middleware/validate.js';
import { notFound } from '../utils/httpError.js';
import { sendMail } from '../utils/mailer.js';
import { mailBody } from '../utils/schemas.js';

// Mounted behind authorize('admin', 'execom')
const router = Router();

router.post('/', validate({ body: mailBody }), async (req, res) => {
  const { subject, message, audience } = req.body;
  let recipients;
  if (audience.type === 'drive') {
    const drive = await Drive.findById(audience.driveId).populate('applicants', 'email');
    if (!drive) throw notFound('Drive');
    recipients = drive.applicants.map((s) => s.email);
  } else {
    const filter = audience.type === 'batch' ? { batch: audience.batch, ...(audience.branch && { branch: audience.branch }) } : {};
    recipients = (await Student.find(filter).select('email')).map((s) => s.email);
  }
  const result = await sendMail({ to: recipients, subject, text: message });
  res.json({
    message: result.sent ? `Email sent to ${result.sent} student(s)` : 'No students matched this audience',
    ...result,
  });
});

export default router;
