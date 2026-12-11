/**
 * Fills the database with realistic demo data.
 *   npm run seed            -> wipes and re-seeds the database in MONGODB_URI
 * Demo logins (printed at the end):
 *   admin@placementcell.dev / Admin@123
 *   execom@placementcell.dev / Execom@123
 *   22CS001 / Student@123
 */
import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import { env } from '../src/config/env.js';
import { connectDB } from '../src/config/db.js';
import { User, Admin, Execom, Student, Drive, Placement, Query, Bill, Alumni } from '../src/models/index.js';

// Small deterministic PRNG so every seed produces the same data
let state = 42;
const rand = () => ((state = (state * 1664525 + 1013904223) % 4294967296) / 4294967296);
const pick = (arr) => arr[Math.floor(rand() * arr.length)];
const between = (min, max, dp = 0) => Number((min + rand() * (max - min)).toFixed(dp));
const daysFromNow = (n) => new Date(Date.now() + n * 864e5);

const FIRST = ['Aarav', 'Ananya', 'Rohan', 'Priya', 'Karthik', 'Sneha', 'Vikram', 'Isha', 'Arjun', 'Meera', 'Aditya', 'Kavya', 'Rahul', 'Diya', 'Nikhil', 'Pooja', 'Siddharth', 'Riya', 'Varun', 'Neha', 'Harsh', 'Tanvi', 'Manav', 'Shreya', 'Yash', 'Aditi', 'Kunal', 'Nandini', 'Dev', 'Sanya'];
const LAST = ['Sharma', 'Iyer', 'Nair', 'Patel', 'Reddy', 'Gupta', 'Menon', 'Joshi', 'Singh', 'Das', 'Kulkarni', 'Rao', 'Verma', 'Pillai', 'Mehta'];
const BRANCH_CODES = { CSE: 'CS', IT: 'IT', ECE: 'EC', EEE: 'EE', ME: 'ME', CE: 'CE' };
const SKILLS = ['JavaScript', 'React', 'Node.js', 'MongoDB', 'Python', 'Java', 'SQL', 'C++', 'AWS', 'Docker', 'Machine Learning', 'Figma', 'MATLAB', 'AutoCAD', 'Embedded C'];

// Fictional companies for the demo
const COMPANIES = [
  { company: 'Nimbus Systems', role: 'Software Engineer', ctc: 12, location: 'Bengaluru', branches: ['CSE', 'IT'], minCgpa: 7.5 },
  { company: 'Brightpath Analytics', role: 'Data Analyst', ctc: 8.5, location: 'Hyderabad', branches: [], minCgpa: 7 },
  { company: 'Orbitron Labs', role: 'Embedded Engineer', ctc: 7.2, location: 'Pune', branches: ['ECE', 'EEE'], minCgpa: 6.5 },
  { company: 'Quantix Fintech', role: 'Backend Developer', ctc: 16, location: 'Mumbai', branches: ['CSE', 'IT'], minCgpa: 8 },
  { company: 'Greenfield Infra', role: 'Graduate Engineer Trainee', ctc: 5.5, location: 'Chennai', branches: ['CE', 'ME'], minCgpa: 6 },
  { company: 'Pixelcraft Studios', role: 'Frontend Developer', ctc: 9, location: 'Remote', branches: ['CSE', 'IT', 'ECE'], minCgpa: 7 },
  { company: 'Voltedge Motors', role: 'Design Engineer', ctc: 6.8, location: 'Coimbatore', branches: ['ME', 'EEE'], minCgpa: 6.5 },
  { company: 'CloudNova', role: 'DevOps Engineer', ctc: 11, location: 'Bengaluru', branches: ['CSE', 'IT', 'ECE'], minCgpa: 7 },
  { company: 'Medisense Health', role: 'ML Engineer', ctc: 14, location: 'Gurugram', branches: ['CSE'], minCgpa: 8.5 },
  { company: 'Sterling Consulting', role: 'Associate Consultant', ctc: 6, location: 'Kochi', branches: [], minCgpa: 6 },
];

async function seed() {
  await connectDB(env.mongoUri);
  console.log(`Seeding ${mongoose.connection.name}...`);
  await Promise.all([User, Drive, Placement, Query, Bill, Alumni].map((m) => m.deleteMany({})));

  const [admin] = await Promise.all([
    Admin.create({ name: 'Dr. Lakshmi Narayan', email: 'admin@placementcell.dev', password: 'Admin@123' }),
  ]);
  const execoms = await Execom.create([
    { name: 'Ritika Bose', email: 'execom@placementcell.dev', designation: 'Student Placement Coordinator', password: 'Execom@123' },
    { name: 'Farhan Ali', email: 'farhan.execom@placementcell.dev', designation: 'Treasurer', password: 'Execom@123' },
  ]);

  // Students (one shared hash keeps seeding fast)
  const hash = await bcrypt.hash('Student@123', 10);
  const studentDocs = [];
  for (const batch of [2025, 2026]) {
    for (const [branch, code] of Object.entries(BRANCH_CODES)) {
      const count = branch === 'CSE' ? 9 : branch === 'IT' || branch === 'ECE' ? 6 : 4;
      for (let i = 1; i <= count; i += 1) {
        const first = pick(FIRST);
        const last = pick(LAST);
        const reg = `${String(batch - 4).slice(2)}${code}${String(i).padStart(3, '0')}`;
        const cgpa = between(6, 9.7, 2);
        studentDocs.push({
          name: `${first} ${last}`,
          email: `${first}.${last}.${reg}@student.placementcell.dev`.toLowerCase(),
          password: hash,
          registerNumber: reg,
          branch,
          batch,
          phone: `9${between(100000000, 999999999)}`,
          gender: pick(['Male', 'Female']),
          dateOfBirth: new Date(batch - 22, Math.floor(rand() * 12), 1 + Math.floor(rand() * 27)),
          cgpa,
          backlogs: rand() < 0.15 ? 1 : 0,
          tenth: { percentage: between(75, 98, 1) },
          twelfth: { percentage: between(70, 97, 1) },
          skills: [pick(SKILLS), pick(SKILLS), pick(SKILLS)].filter((v, idx, a) => a.indexOf(v) === idx),
          address: { city: pick(['Kochi', 'Chennai', 'Bengaluru', 'Pune', 'Hyderabad']), state: 'India' },
        });
      }
    }
  }
  // Fixed, easy-to-remember demo student
  Object.assign(studentDocs.find((s) => s.registerNumber === '22CS001'), {
    name: 'Ananya Iyer',
    email: 'student@placementcell.dev',
    cgpa: 8.62,
    backlogs: 0,
    skills: ['React', 'Node.js', 'MongoDB', 'Python'],
    linkedinUrl: 'https://www.linkedin.com/',
  });
  const students = await Student.insertMany(studentDocs);
  const byBatch = (b) => students.filter((s) => s.batch === b);

  // Drives: past ones for the 2025 batch, mixed for 2026
  const drives = [];
  COMPANIES.forEach((c, idx) => {
    const isPast = idx < 6;
    const batch = isPast ? 2025 : 2026;
    const driveDate = isPast ? daysFromNow(-200 + idx * 25) : daysFromNow(4 + (idx - 6) * 6);
    drives.push({
      company: c.company,
      role: c.role,
      ctc: c.ctc,
      location: c.location,
      description: `${c.company} is hiring ${c.role}s from the ${batch} batch. The process has an online assessment, a technical interview and an HR round. Selected candidates join after graduation.`,
      driveDate,
      lastDateToApply: new Date(driveDate.getTime() - 3 * 864e5),
      contactEmail: `careers@${c.company.toLowerCase().replace(/\s+/g, '')}.example`,
      eligibility: { branches: c.branches, batch, minCgpa: c.minCgpa, maxBacklogs: 0 },
      createdBy: admin._id,
    });
  });
  // A couple of 2026 drives already happened
  drives.push(
    { ...drives[1], driveDate: daysFromNow(-40), lastDateToApply: daysFromNow(-45), eligibility: { ...drives[1].eligibility, batch: 2026 } },
    { ...drives[5], driveDate: daysFromNow(-20), lastDateToApply: daysFromNow(-24), eligibility: { ...drives[5].eligibility, batch: 2026 } },
  );
  const driveDocs = await Drive.insertMany(drives);

  // Applicants + placements
  const placements = [];
  for (const drive of driveDocs) {
    const eligible = students.filter((s) => drive.eligibilityGaps(s).length === 0);
    const applicants = eligible.filter((s) => s.registerNumber !== '22CS001' && rand() < 0.75);
    drive.applicants = applicants.map((s) => s._id);
    await drive.save();
    if (drive.driveDate < new Date()) {
      for (const s of applicants) {
        if (rand() < 0.6 && !placements.some((p) => p.student.equals(s._id) && p.company === drive.company)) {
          placements.push({ student: s._id, drive: drive._id, company: drive.company, role: drive.role, ctc: drive.ctc, offerDate: drive.driveDate, verified: rand() < 0.85 });
        }
      }
    }
  }
  await Placement.insertMany(placements);

  // Forum
  const askers = byBatch(2026);
  await Query.create([
    { question: 'Is there a dress code for the Nimbus Systems interview day?', askedBy: askers[1]._id, answer: { text: 'Formal attire please. Carry two printed copies of your resume and your college ID.', answeredBy: execoms[0]._id, answeredAt: daysFromNow(-2) } },
    { question: 'Can students with one active backlog apply for CloudNova?', askedBy: askers[5]._id, answer: { text: 'No, CloudNova requires zero active backlogs at the time of the drive.', answeredBy: admin._id, answeredAt: daysFromNow(-1) } },
    { question: 'Will there be an aptitude training session before the Quantix drive?', askedBy: askers[9]._id },
    { question: 'How do I update my CGPA after the latest semester results?', askedBy: askers[0]._id },
  ]);

  // Bills
  await Bill.create([
    { title: 'Printing of offer letters', amount: 1850, date: daysFromNow(-30), category: 'Printing', createdBy: execoms[1]._id },
    { title: 'Refreshments for Nimbus drive panel', amount: 4200, date: daysFromNow(-25), category: 'Food', createdBy: execoms[1]._id },
    { title: 'Cab for Quantix HR team', amount: 2600, date: daysFromNow(-12), category: 'Travel', createdBy: execoms[0]._id },
    { title: 'Mock interview workshop', amount: 7500, date: daysFromNow(-6), category: 'Event', createdBy: admin._id },
  ]);

  // Alumni
  await Alumni.create([
    { name: 'Rahul Menon', email: 'rahul.menon@alumni.example', batch: 2022, branch: 'CSE', company: 'Nimbus Systems', designation: 'Senior Software Engineer', ctc: 24, willingToMentor: true },
    { name: 'Sneha Pillai', email: 'sneha.pillai@alumni.example', batch: 2023, branch: 'ECE', company: 'Orbitron Labs', designation: 'Firmware Engineer', ctc: 11, willingToMentor: true },
    { name: 'Arjun Rao', email: 'arjun.rao@alumni.example', batch: 2021, branch: 'ME', company: 'Voltedge Motors', designation: 'Product Lead', ctc: 18 },
    { name: 'Meera Das', email: 'meera.das@alumni.example', batch: 2024, branch: 'IT', company: 'Brightpath Analytics', designation: 'Data Analyst', ctc: 9.5, willingToMentor: true },
  ]);

  console.log(`Seeded ${students.length} students, ${driveDocs.length} drives, ${placements.length} placements.`);
  console.log('\nDemo logins:');
  console.log('  Admin   admin@placementcell.dev  / Admin@123');
  console.log('  Execom  execom@placementcell.dev / Execom@123');
  console.log('  Student 22CS001                  / Student@123');
  await mongoose.disconnect();
}

seed().catch(async (err) => {
  console.error(err);
  await mongoose.disconnect();
  process.exit(1);
});
