const express = require('express');
const Student = require('../models/Student');
const Enrollment = require('../models/Enrollment');
const { HttpError, asyncHandler, assertObjectId } = require('../lib/errors');

const router = express.Router();

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
const asTrimmedString = (value) => (value === undefined || value === null ? '' : String(value).trim());

// GET /api/students?search=term  -> all students, or those whose name contains the term / whose ID equals it
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const search = asTrimmedString(req.query.search);
    const filter = search
      ? { $or: [{ name: { $regex: escapeRegex(search), $options: 'i' } }, { studentId: search }] }
      : {};
    const students = await Student.find(filter).sort({ name: 1, studentId: 1 });
    res.json(students);
  })
);

// GET /api/students/:id
router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id, 'student id');
    const student = await Student.findById(req.params.id);
    if (!student) throw new HttpError(404, 'Student not found');
    res.json(student);
  })
);

// POST /api/students  { name, studentId, phone, zip }
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    const data = {
      name: asTrimmedString(body.name),
      studentId: asTrimmedString(body.studentId),
      phone: asTrimmedString(body.phone),
      zip: asTrimmedString(body.zip),
    };

    const missing = Object.entries({ name: 'Name', studentId: 'Student ID', phone: 'Phone', zip: 'ZIP code' })
      .filter(([key]) => !data[key])
      .map(([, label]) => label);
    if (missing.length) {
      throw new HttpError(400, `Required field(s) missing: ${missing.join(', ')}`);
    }

    if (await Student.exists({ studentId: data.studentId })) {
      throw new HttpError(409, `A student with ID ${data.studentId} already exists`);
    }

    const student = await Student.create(data);
    res.status(201).json({ message: 'Student added successfully', student });
  })
);

// DELETE /api/students/:id  -> also removes all of the student's enrollments
router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id, 'student id');
    const student = await Student.findByIdAndDelete(req.params.id);
    if (!student) throw new HttpError(404, 'Student not found or already deleted');

    const { deletedCount } = await Enrollment.deleteMany({ student: student._id });
    res.json({ message: 'Student deleted successfully', student, enrollmentsRemoved: deletedCount });
  })
);

module.exports = router;
