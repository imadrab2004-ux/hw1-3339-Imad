# CIS 3339 Homework 1 — Student Management System

A full-stack Student Management System that migrates the original HTML/JavaScript starter app to:

- **Vue 3** (Composition API with `<script setup>`), **Vue Router**, and **Pinia**, built with **Vite**
- **Node.js / Express 5** REST API
- **MongoDB** (via **Mongoose**) instead of `students.json`

Express serves both the REST API (`/api/...`) and the production Vue build, so the whole app runs from one URL:

> **http://localhost:3000**

---

## Required software

| Software | Version |
| --- | --- |
| Node.js | 20.19 or newer (22 LTS recommended) |
| npm | comes with Node.js |
| MongoDB Community Edition | 6.0 or newer, running locally on port 27017 |

No MongoDB Atlas, cloud database, or credentials are needed.

## Environment variables

The real environment file is committed at **`backend/.env`**:

```env
MONGODB_URI=mongodb://127.0.0.1:27017/cis3339_homework1
PORT=3000
```

| Variable | Purpose |
| --- | --- |
| `MONGODB_URI` | Local MongoDB connection string. The `cis3339_homework1` database does not need to exist. |
| `PORT` | Port for the Express server (defaults to 3000). |

It contains no passwords or secrets.

---

## 1. Start MongoDB Community Edition

Start the local MongoDB service with whichever method matches how it was installed:

- **Windows:** MongoDB runs as the **MongoDB** Windows service by default. If it isn't running, open *Services* and start **MongoDB Server**, or run `net start MongoDB` in an Administrator terminal.
- **macOS (Homebrew):** `brew services start mongodb-community`
- **Linux (systemd):** `sudo systemctl start mongod`
- **Any OS (manual):** `mongod --dbpath <some-empty-folder>`

You do **not** need to create the database, collections, or indexes. They're created automatically when the server starts.

## 2. Install, build, and start

Run these from the **project root** (the folder that contains this README):

```bash
npm install      # installs root, backend/, and frontend/ dependencies
npm run build    # builds the Vue app into frontend/dist
npm start        # starts Express on http://localhost:3000
```

Then open **http://localhost:3000** in a browser.

`npm install` at the root runs a `postinstall` script that installs `backend/` and `frontend/` automatically.

If the server starts before MongoDB is running, it keeps retrying every 5 seconds and the API returns `503 Database is unavailable` until the connection succeeds.

### Optional: development mode (hot reload)

```bash
npm run dev:backend     # terminal 1 – API on http://localhost:3000
npm run dev:frontend    # terminal 2 – Vite dev server on http://localhost:5173 (proxies /api to :3000)
```

---

## Features

### Students (`/students`)
- Add a student (name, student ID, phone, ZIP). All fields are required and validated, and duplicate student IDs are rejected.
- Search by name (partial, case-insensitive) or by exact student ID.
- Display all students or the search results.
- Delete a student. That student's enrollments are deleted too.

### Courses (`/courses`)
- Add a course (course ID + name). Course IDs are normalized (`cis  3339` → `CIS 3339`), so duplicates are rejected regardless of case or spacing.
- List all courses with their enrollment counts.
- Delete a course. That course's enrollments are deleted too.
- A **Roster** button jumps to the course's student list.

### Enrollments (`/enrollments`)
- Pick an existing student and course (the dropdowns are loaded from the API) and enroll the student.
- Duplicate enrollments are rejected.
- Pick a course and list every enrolled student, with an option to unenroll individual students.

### UI
- A consistent layout with Vue Router navigation. Refreshing any routed page works in production thanks to the Express history fallback.
- Responsive at desktop and mobile widths (tables stack into cards on small screens).
- Accessible labeled controls, `aria-invalid`/`aria-describedby` on field errors, live regions for status and toasts, a skip link, and visible focus styles.
- Clear loading, success, validation, error, and empty states.

---

## REST API

All responses are JSON. Errors use the shape `{ "error": "message" }`.

| Method | Endpoint | Description | Success | Errors |
| --- | --- | --- | --- | --- |
| GET | `/api/health` | Server + DB status | 200 | — |
| GET | `/api/students?search=term` | List or search students | 200 | 503 |
| GET | `/api/students/:id` | One student | 200 | 400, 404 |
| POST | `/api/students` | `{ name, studentId, phone, zip }` | 201 | 400, 409 |
| DELETE | `/api/students/:id` | Delete student and their enrollments | 200 | 400, 404 |
| GET | `/api/courses` | List courses (with `enrollmentCount`) | 200 | 503 |
| POST | `/api/courses` | `{ courseId, name }` | 201 | 400, 409 |
| DELETE | `/api/courses/:id` | Delete course and its enrollments | 200 | 400, 404 |
| GET | `/api/enrollments?courseId=:id` | Students enrolled in a course | 200 | 400, 404 |
| POST | `/api/enrollments` | `{ studentId, courseId }` (MongoDB `_id`s) | 201 | 400, 404, 409 |
| DELETE | `/api/enrollments/:id` | Remove one enrollment | 200 | 400, 404 |

`503` is returned whenever MongoDB is unreachable.

## Data model and integrity

| Collection | Fields | Rules |
| --- | --- | --- |
| `students` | `name`, `studentId`, `phone`, `zip`, timestamps | `studentId` unique index; 1–10 digits; phone has 7–15 digits; ZIP is `12345` or `12345-6789` |
| `courses` | `courseId`, `name`, timestamps | `courseId` unique index (normalized to uppercase) |
| `enrollments` | `student` (ref), `course` (ref), timestamps | Compound unique index on `{ student, course }` |

- On startup the server creates the collections and synchronizes all indexes (`createCollection` + `syncIndexes`), so an empty or nonexistent database works with no manual setup.
- Enrollments can only be created for a student and course that exist.
- Deleting a student or course also deletes its enrollments (`Enrollment.deleteMany`).
- Duplicates are checked before inserting, and the unique indexes also enforce them (duplicate-key error → `409`).

---

## Project structure

```
cis3339-homework1/
├── package.json            # root scripts: install / build / start
├── backend/
│   ├── .env                # MONGODB_URI and PORT (committed on purpose)
│   ├── server.js           # Express app: API, static dist, SPA fallback
│   ├── lib/db.js           # MongoDB connection, retry, auto-initialization
│   ├── lib/errors.js       # HttpError + JSON error handler
│   ├── models/             # Student, Course, Enrollment (Mongoose schemas)
│   └── routes/             # students, courses, enrollments routers
└── frontend/
    ├── vite.config.js      # build → frontend/dist, dev proxy /api → :3000
    └── src/
        ├── main.js, App.vue
        ├── router/         # Vue Router (history mode)
        ├── stores/         # Pinia: students, courses, enrollments, notifications
        ├── api/client.js   # fetch wrapper for the REST API
        ├── utils/          # client-side validators
        ├── components/     # FormField, SectionCard, StatusMessage, StudentForm, StudentSearch,
        │                   # StudentTable, CourseForm, CourseTable, EnrollmentForm, CourseRoster, ...
        └── views/          # StudentsView, CoursesView, EnrollmentsView, NotFoundView
```

## Quick test plan

1. Students: add **John / 1001 / 555-1234 / 77001**, search "John", add **Jane / 1002 / 555-5678 / 77002**, try ID 1001 again (rejected), then delete John.
2. Courses: add **CIS 3339 – Enterprise Applications Development** and **CIS 3368 – Advanced Object-Oriented Programming**, try CIS 3339 again (rejected).
3. Enrollments: enroll students, try a duplicate (rejected), list a course's roster, then delete a student or course and confirm its enrollments are gone.
4. Restart the server and refresh. The data is still there (inspect with `mongosh cis3339_homework1` → `db.students.find()`).
