# 🎓 Smart Placement Cell

A full-stack **MERN** (MongoDB, Express, React, Node.js) web app that runs a college placement cell: placement drives, student eligibility, applications, offers, analytics, a Q&A forum, expenses and the alumni network, all in one place.

![Admin dashboard](docs/screenshots/admin-dashboard.png)

<p align="center">
  <img alt="React 19" src="https://img.shields.io/badge/React-19.3-61DAFB?logo=react&logoColor=white">
  <img alt="Vite 8" src="https://img.shields.io/badge/Vite-8.4-646CFF?logo=vite&logoColor=white">
  <img alt="Node 22" src="https://img.shields.io/badge/Node.js-22-339933?logo=node.js&logoColor=white">
  <img alt="Express 5" src="https://img.shields.io/badge/Express-5.3-000000?logo=express&logoColor=white">
  <img alt="MongoDB 8" src="https://img.shields.io/badge/MongoDB-8-47A248?logo=mongodb&logoColor=white">
  <img alt="Mongoose 9" src="https://img.shields.io/badge/Mongoose-9.13-880000">
  <img alt="Tailwind CSS 4" src="https://img.shields.io/badge/Tailwind_CSS-4.3-06B6D4?logo=tailwindcss&logoColor=white">
</p>

---

## Table of contents

- [Features](#features)
- [Screenshots](#screenshots)
- [Tech stack](#tech-stack)
- [Architecture](#architecture)
- [MongoDB design](#mongodb-design)
- [Getting started](#getting-started)
- [Demo accounts](#demo-accounts)
- [Deployment](#deployment)
- [API reference](#api-reference)
- [Project structure](#project-structure)
- [Testing](#testing)
- [Security](#security)
- [Credits](#credits)

---

## Features

The app has three roles, and each one sees its own portal.

### 👩‍💼 Admin (Placement Officer)
- **Dashboard analytics:** placement rate, average and highest CTC, branch-wise and year-wise charts, top recruiters and upcoming drives, filterable by batch
- **Student management:** search, filter (branch, batch, placed or not), paginate, view full profiles, reset passwords, delete
- **Bulk import** of students from a CSV, with a row-by-row error report
- **Placement drives:** create, edit and delete drives with eligibility rules (branches, batch, minimum CGPA, maximum backlogs, 10th/12th %)
- **Applicants list** per drive, with CSV export
- **Placements:** verify the offers students report; export to CSV
- **Forum:** answer student questions
- **Bills:** track expenses by category
- **Alumni network** and **execom member** management
- **Bulk email** to a batch, a branch or all applicants of a drive

### 🧑‍🤝‍🧑 Execom (student coordinators)
- Dashboard, student directory and placements (read only)
- Answer forum questions, manage bills, send emails

### 🎓 Student
- Home page with eligible drives, application count, offers and profile completeness
- **Eligibility check on every drive**, with the exact reason when not eligible (e.g. "CGPA below 7.5")
- Apply to or withdraw from drives in one click (before the deadline)
- Profile with academics, skills, resume and LinkedIn links
- Report offers (the admin verifies them)
- Ask questions in the forum; browse alumni mentors
- Temporary password on account creation, with a **forced password change on first login**

---

## Screenshots

| Login | Student directory |
| --- | --- |
| ![Login](docs/screenshots/login.png) | ![Students](docs/screenshots/admin-students.png) |

| Student: drives with eligibility | Admin: create a drive |
| --- | --- |
| ![Student drives](docs/screenshots/student-drives.png) | ![New drive form](docs/screenshots/admin-drive-form.png) |

| Student home | Placements (offer verification) |
| --- | --- |
| ![Student home](docs/screenshots/student-home.png) | ![Placements](docs/screenshots/admin-placements.png) |

| Discussion forum | Mobile |
| --- | --- |
| ![Forum](docs/screenshots/student-forum.png) | <img src="docs/screenshots/mobile-drives.png" alt="Mobile view" width="260"> |

---

## Tech stack

| Layer | Technology | Version | Why |
| --- | --- | --- | --- |
| **Frontend** | React | 19.3 | UI library; uses React 19 features such as `useActionState` and `use()` |
| | Vite | 8.4 | Fast dev server and production build |
| | React Router | 8.5 | Client-side routing with role-based route guards |
| | Tailwind CSS | 4.3 | Utility-first styling, responsive layout |
| | Recharts | 3.11 | Dashboard charts |
| | Axios | 1.22 | HTTP client (sends the auth cookie) |
| **Backend** | Node.js | 22 LTS | Runtime |
| | Express | 5.3 | REST API; Express 5 forwards errors from async handlers automatically |
| | Mongoose | 9.13 | MongoDB ODM: schemas, discriminators, aggregation |
| | Zod | 4.6 | Request validation |
| | jsonwebtoken + bcryptjs | 9 / 3 | JWT auth in an httpOnly cookie, password hashing |
| | Helmet, express-rate-limit | 9 / 8 | Security headers, login brute-force protection |
| | Nodemailer | 10 | Emails (falls back to console logging without SMTP) |
| **Database** | MongoDB | 8 | Local, Docker, or MongoDB Atlas |
| **Testing** | Vitest + Supertest | 5 / 7 | API integration tests against a real MongoDB |
| **DevOps** | Docker, Docker Compose, GitHub Actions, Render | | One-command local stack, CI, one-click deploy |

---

## Architecture

```
┌──────────────────────────┐   HTTPS + httpOnly JWT cookie   ┌───────────────────────────┐        ┌──────────────┐
│  React 19 SPA (Vite)     │ ──────────────────────────────▶ │  Express 5 REST API       │ ─────▶ │  MongoDB 8   │
│  • React Router guards   │          /api/*  (JSON)         │  • authenticate/authorize │Mongoose│  (Atlas /    │
│  • Auth context          │ ◀────────────────────────────── │  • Zod validation         │ ◀───── │   Docker)    │
│  • Tailwind UI, Recharts │                                 │  • Aggregation pipelines  │        └──────────────┘
└──────────────────────────┘                                 └───────────────────────────┘
              ▲                                                            │
              └──────────── In production Express also serves the React build (one deployable unit)
```

- **Single origin in production:** Express serves `client/dist`, so cookies, CORS and deployment stay simple. In development, the Vite dev server proxies `/api` to Express.
- **Request pipeline:** `helmet → json → cookieParser → authenticate → authorize(role) → validate(zod) → route handler → errorHandler`

---

## MongoDB design

Six collections, designed around how the app reads data:

| Collection | Purpose | Notable design |
| --- | --- | --- |
| `users` | Admins, execom members and students | **Mongoose discriminators** (`role` key): one collection, three schemas. Unique index on `email`; **sparse unique index** on `registerNumber` (only students have one); compound index `{ role, batch, branch }` |
| `drives` | Placement drives | Embedded `eligibility` sub-document; `applicants` stored as an array of ObjectId refs, updated atomically with `$addToSet` / `$pull`; **text index** on company, role and description for search |
| `placements` | Offers | Refs to the student and drive; unique compound index `{ student, company }` with a case-insensitive collation |
| `queries` | Forum Q&A | Embedded answer sub-document |
| `bills` | Expenses | Grouped by category with `$group` |
| `alumni` | Alumni network | |

**Aggregation pipelines** power the analytics (`server/src/routes/stats.js`, `students.js`):

- **Branch-wise placement:** `$match → $lookup (placements) → $group by branch with $cond → $project`
- **Year-wise report:** `$lookup (users) → $unwind → $group by batch with $addToSet / $avg / $max → $round`
- **Top recruiters:** `$group by company → $sort → $limit`
- **Student directory:** `$lookup` adds each student's offers, `$addFields` computes `offerCount` and `bestCtc`, and `$facet` returns the page and the total count in one query

Other things worth mentioning: `populate()` for joins in simple reads, `insertMany({ ordered: false })` for the bulk import (it keeps going past duplicates and reports which rows failed), and cascading cleanup when a student is deleted.

---

## Getting started

### Prerequisites
- Node.js **22+**
- MongoDB: local install, Docker (`docker run -d -p 27017:27017 mongo:8`), or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster

### 1. Clone and install

```bash
git clone https://github.com/poorvishuklaa/placement-cell.git
```

```bash
cd placement-cell && npm install && npm run install:all
```

### 2. Configure the server

```bash
cp server/.env.example server/.env
```

Edit `server/.env` and set at least `MONGODB_URI` and `JWT_SECRET`. All variables are explained in [`server/.env.example`](server/.env.example).

### 3. Seed demo data (optional but recommended)

```bash
npm run seed
```

This creates 66 students, 12 drives, about 47 offers, plus forum posts, bills and alumni.

### 4. Run

```bash
npm run dev
```

- Frontend: http://localhost:5173
- API: http://localhost:5000/api/health

### Or run everything with Docker

```bash
docker compose up --build
```

```bash
docker compose exec app node server/scripts/seed.js
```

Open http://localhost:5000.

---

## Demo accounts

After `npm run seed`:

| Role | Login | Password |
| --- | --- | --- |
| Admin | `admin@placementcell.dev` | `Admin@123` |
| Execom | `execom@placementcell.dev` | `Execom@123` |
| Student | `22CS001` (or `student@placementcell.dev`) | `Student@123` |

The login page also has one-click buttons that fill in these accounts.

---

## Deployment

The app deploys as **one web service** (Express serves the React build) plus a **MongoDB Atlas** database. Both have free tiers.

### Step 1: MongoDB Atlas
1. Create a free **M0** cluster at [mongodb.com/atlas](https://www.mongodb.com/atlas).
2. Under **Database Access**, add a database user.
3. Under **Network Access**, allow `0.0.0.0/0` (Render uses changing IPs).
4. Click **Connect → Drivers** and copy the connection string, e.g.
   `mongodb+srv://<user>:<password>@cluster0.xxxxx.mongodb.net/placement-cell`

### Step 2: Render (uses the included [`render.yaml`](render.yaml))
1. Sign in at [render.com](https://render.com) with GitHub (no card needed for the free plan).
2. Choose **New → Blueprint**, give Render access to this repository, and select it.
3. Paste the Atlas connection string into `MONGODB_URI`. `JWT_SECRET` is generated for you.
4. Click **Deploy Blueprint**. The first build takes a few minutes; Render then checks `/api/health`.
5. Because `SEED_DEMO_DATA=true`, the demo data and [demo accounts](#demo-accounts) are loaded automatically on the first start (only when the database is empty).

> **For real use:** set `SEED_DEMO_DATA=false`, add `ADMIN_EMAIL` and `ADMIN_PASSWORD` in the Render dashboard, and point `MONGODB_URI` at an empty database. The first admin is then created from those values.
>
> **Free plan note:** the service sleeps after 15 minutes without traffic and takes about a minute to wake up on the next visit.

### Other options
- **Any Docker host** (Railway, Fly.io, a VPS): build the included `Dockerfile`, then set `MONGODB_URI`, `JWT_SECRET`, `ADMIN_EMAIL` and `ADMIN_PASSWORD`.
- **Split hosting** (e.g. frontend on Vercel, API on Render): build the client with `VITE_API_URL=https://your-api.onrender.com`, and set `CLIENT_URL=https://your-app.vercel.app` on the API. Cookies then switch to `SameSite=None; Secure` automatically.

### Production environment variables

| Variable | Required | Description |
| --- | --- | --- |
| `MONGODB_URI` | ✅ | MongoDB connection string |
| `JWT_SECRET` | ✅ | Long random string used to sign tokens |
| `NODE_ENV` | ✅ | `production` |
| `ADMIN_EMAIL`, `ADMIN_PASSWORD` | First run | Creates the first admin if none exists |
| `SEED_DEMO_DATA` | | `true` loads demo data on first start if the database is empty |
| `JWT_EXPIRES_IN` | | Token lifetime (default `7d`) |
| `CLIENT_URL` | | Only for split hosting (enables CORS) |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | | Real email delivery (otherwise emails are logged) |

### CI/CD
[`.github/workflows/ci.yml`](.github/workflows/ci.yml) runs on every push and pull request. It starts a MongoDB 8 service, runs the API tests, lints and builds the client, and builds the Docker image. Render redeploys automatically when `main` changes.

---

## API reference

All routes are under `/api`. Every route except `/auth/login`, `/auth/logout`, `/auth/me` and `/health` needs the auth cookie.

| Method | Endpoint | Role | Description |
| --- | --- | --- | --- |
| POST | `/auth/login` | public | Log in with email or register number (rate limited) |
| POST | `/auth/logout` | any | Clear the session cookie |
| GET | `/auth/me` | any | Current user, or `null` |
| PATCH | `/auth/password` | any | Change password |
| GET | `/stats?batch=` | admin, execom | Dashboard analytics (aggregations) |
| GET | `/students?search&branch&batch&placed&page&format=csv` | admin, execom | Student directory / CSV export |
| GET | `/students/:id` | admin, execom | Student profile, offers and applied drives |
| POST | `/students` | admin | Create a student (temporary password) |
| POST | `/students/bulk` | admin | Bulk import |
| PATCH | `/students/:id` | admin | Update a student |
| POST | `/students/:id/reset-password` | admin | Issue a new temporary password |
| DELETE | `/students/:id` | admin | Delete a student and their related data |
| GET / PATCH | `/students/me` | student | Own profile and offers / update profile |
| GET | `/drives?status=upcoming\|past\|all&search` | any | List drives (students also get eligibility) |
| GET | `/drives/:id` | any | Drive details |
| POST / PUT / DELETE | `/drives`, `/drives/:id` | admin | Manage drives |
| POST / DELETE | `/drives/:id/apply` | student | Apply / withdraw |
| GET | `/drives/:id/applicants?format=csv` | admin, execom | Applicants / CSV export |
| GET | `/placements?batch&verified&format=csv` | admin, execom | Offers |
| POST | `/placements` | student | Report an offer |
| PATCH | `/placements/:id/verify` | admin | Verify or unverify an offer |
| DELETE | `/placements/:id` | student (own, unverified), admin | Remove an offer |
| GET / POST | `/forum` | any / student | List questions / ask one |
| PATCH / DELETE | `/forum/:id` | owner, staff | Edit / delete a question |
| POST | `/forum/:id/answer` | admin, execom | Answer a question |
| GET / POST / DELETE | `/bills`, `/bills/:id` | admin, execom | Expenses |
| GET | `/alumni` | any | Alumni list |
| POST / PUT / DELETE | `/alumni`, `/alumni/:id` | admin | Manage alumni |
| GET / POST / DELETE | `/execom`, `/execom/:id` | admin | Manage execom members |
| POST | `/mail` | admin, execom | Email a batch, a branch, a drive's applicants or everyone |
| GET | `/health` | public | Health check |

Errors always use the format `{ "message": "...", "details"?: [...] }`, with the right status code (400, 401, 403, 404, 409, 429 or 500).

---

## Project structure

```
placement-cell/
├── client/                     # React 19 + Vite frontend
│   ├── src/
│   │   ├── api/client.js       # Axios instance, CSV download helper
│   │   ├── context/            # AuthContext (session state)
│   │   ├── hooks/useFetch.js   # Data-fetching hook with abort support
│   │   ├── components/         # Layout (sidebar) and reusable UI kit
│   │   ├── pages/
│   │   │   ├── admin/          # Dashboard, Students, Placements, Bills, Execom, SendMail
│   │   │   ├── student/        # Home, Profile
│   │   │   └── shared/         # Drives, Forum, Alumni (role-aware)
│   │   └── App.jsx             # Routes and role guards (lazy-loaded pages)
│   └── vite.config.js          # /api proxy for development
├── server/                     # Express 5 + Mongoose 9 API
│   ├── src/
│   │   ├── config/             # env, db connection
│   │   ├── models/             # User (+discriminators), Drive, Placement, Query, Bill, Alumni
│   │   ├── middleware/         # auth (JWT + RBAC), Zod validation, error handler
│   │   ├── routes/             # One router per resource
│   │   ├── utils/              # Zod schemas, mailer, CSV, password generator
│   │   ├── app.js              # Express app (also serves the React build)
│   │   └── server.js           # Entry point, graceful shutdown
│   ├── scripts/seed.js         # Demo data
│   └── tests/                  # Vitest + Supertest API tests
├── docs/screenshots/           # README images
├── Dockerfile                  # Multi-stage build (client + server, one image)
├── docker-compose.yml          # App + MongoDB for local use
├── render.yaml                 # Render Blueprint
└── .github/workflows/ci.yml    # CI pipeline
```

---

## Testing

The API tests run against a real MongoDB database (`placement-cell-test`):

```bash
npm test
```

They cover authentication and cookies, role-based access, password rules, drive eligibility and applying, CSV export, bulk import with duplicates, aggregation-based filters and stats, profile field allow-listing, and cascading deletes. Use `MONGODB_URI_TEST` to point the tests at a different database.

---

## Security

- Passwords hashed with **bcrypt**; the hash is never returned (`select: false` plus a `toJSON` transform)
- JWT stored in an **httpOnly, SameSite** cookie (`Secure` in production), with an expiry, so JavaScript can't read it
- **Role-based access control** on every route, and route guards in the UI
- **Zod validation** on every request body, query and params; students can only edit an allow-listed set of profile fields
- **Rate limiting** on login (10 attempts per 15 minutes per IP)
- **Helmet** security headers; a 1 MB JSON body limit
- New accounts get a random temporary password and must change it on first login
- Generic "Invalid credentials" message, so the login doesn't reveal which accounts exist

---

## Credits

This project started from the open-source **Smart Placement Cell** backend by [Vishnu Viswambharan](https://github.com/vishnuv55) and [Anandhakrishnan M](https://github.com/anandhakrishnanm). It has since been rebuilt into a full MERN application by [@poorvishuklaa](https://github.com/poorvishuklaa): a new React frontend, a redesigned MongoDB schema and API, analytics, tests, Docker and deployment setup.

## License

ISC
