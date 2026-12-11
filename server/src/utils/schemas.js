import { z } from 'zod';
import mongoose from 'mongoose';
import { BRANCHES } from '../models/index.js';

export const objectId = z.string().refine((v) => mongoose.isValidObjectId(v), 'must be a valid id');
export const idParam = z.object({ id: objectId });

const optionalUrl = z.union([z.url(), z.literal('')]).optional();
const year = z.coerce.number().int().min(2000).max(2100);

export const password = z
  .string()
  .min(8, 'must be at least 8 characters')
  .max(72)
  .regex(/[A-Za-z]/, 'must contain a letter')
  .regex(/\d/, 'must contain a number');

export const pagination = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().trim().max(100).optional(),
});

const mark = z.object({ percentage: z.coerce.number().min(0).max(100).optional(), cgpa: z.coerce.number().min(0).max(10).optional() });

export const studentCreate = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.email(),
  registerNumber: z.string().trim().min(3).max(20),
  branch: z.enum(BRANCHES),
  batch: year,
});

export const studentAdminUpdate = studentCreate.partial().extend({
  cgpa: z.coerce.number().min(0).max(10).optional(),
  backlogs: z.coerce.number().int().min(0).optional(),
});

export const studentProfileUpdate = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: z.string().trim().regex(/^[+\d][\d\s-]{6,15}$/, 'must be a valid phone number').optional().or(z.literal('')),
  gender: z.enum(['Male', 'Female', 'Other']).optional(),
  dateOfBirth: z.coerce.date().optional(),
  cgpa: z.coerce.number().min(0).max(10).optional(),
  backlogs: z.coerce.number().int().min(0).max(50).optional(),
  tenth: mark.optional(),
  twelfth: mark.optional(),
  skills: z.array(z.string().trim().min(1).max(30)).max(30).optional(),
  resumeUrl: optionalUrl,
  linkedinUrl: optionalUrl,
  address: z
    .object({ line1: z.string().max(120).optional(), city: z.string().max(60).optional(), state: z.string().max(60).optional(), zip: z.string().max(10).optional() })
    .optional(),
});

export const driveBody = z
  .object({
    company: z.string().trim().min(2).max(80),
    role: z.string().trim().min(2).max(80),
    description: z.string().trim().min(10).max(5000),
    location: z.string().trim().max(80).optional(),
    ctc: z.coerce.number().min(0).max(500).optional(),
    driveDate: z.coerce.date(),
    lastDateToApply: z.coerce.date(),
    contactEmail: z.union([z.email(), z.literal('')]).optional(),
    applyUrl: optionalUrl,
    eligibility: z
      .object({
        branches: z.array(z.enum(BRANCHES)).default([]),
        batch: year.optional().or(z.literal('').transform(() => undefined)),
        minCgpa: z.coerce.number().min(0).max(10).default(0),
        maxBacklogs: z.coerce.number().int().min(0).default(0),
        minTenth: z.coerce.number().min(0).max(100).default(0),
        minTwelfth: z.coerce.number().min(0).max(100).default(0),
      })
      .default({}),
  })
  .refine((d) => d.lastDateToApply <= d.driveDate, { message: 'must be on or before the drive date', path: ['lastDateToApply'] });

export const placementBody = z.object({
  company: z.string().trim().min(2).max(80),
  role: z.string().trim().max(80).optional(),
  ctc: z.coerce.number().min(0).max(500),
  offerDate: z.coerce.date().optional(),
  drive: objectId.optional(),
});

export const billBody = z.object({
  title: z.string().trim().min(2).max(100),
  amount: z.coerce.number().min(0).max(10_000_000),
  date: z.coerce.date(),
  category: z.enum(['Travel', 'Food', 'Printing', 'Event', 'Other']).default('Other'),
  description: z.string().trim().max(500).optional(),
});

export const alumniBody = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.email(),
  phone: z.string().trim().max(20).optional(),
  batch: year.optional(),
  branch: z.string().trim().max(20).optional(),
  company: z.string().trim().max(80).optional(),
  designation: z.string().trim().max(80).optional(),
  ctc: z.coerce.number().min(0).max(500).optional(),
  linkedinUrl: optionalUrl,
  willingToMentor: z.boolean().optional(),
});

export const execomBody = z.object({
  name: z.string().trim().min(2).max(80),
  email: z.email(),
  designation: z.string().trim().min(2).max(60),
  password,
});

export const mailBody = z.object({
  subject: z.string().trim().min(3).max(150),
  message: z.string().trim().min(5).max(10_000),
  audience: z.discriminatedUnion('type', [
    z.object({ type: z.literal('all') }),
    z.object({ type: z.literal('batch'), batch: year, branch: z.enum(BRANCHES).optional() }),
    z.object({ type: z.literal('drive'), driveId: objectId }),
  ]),
});
