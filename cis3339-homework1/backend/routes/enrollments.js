const express = require('express');
const Student = require('../models/Student');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const { HttpError, asyncHandler, assertObjectId } = require('../lib/errors');

const router = express.Router();

/** Shapes a populated enrollment into a flat object the frontend can render directly. */
const toDto = (enrollment) => ({
  id: enrollment.id,
  createdAt: enrollment.createdAt,
  student: enrollment.student && enrollment.student.toJSON ? enrollment.student.toJSON() : enrollment.student,
  course: enrollment.course && enrollment.course.toJSON ? enrollment.course.toJSON() : enrollment.course,
});

// GET /api/enrollments?courseId=<course _id> -> roster for one course (or every enrollment when omitted)
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const filter = {};
    if (req.query.courseId) {
      assertObjectId(req.query.courseId, 'course id');
      if (!(await Course.exists({ _id: req.query.courseId }))) throw new HttpError(404, 'Course not found');
      filter.course = req.query.courseId;
    }

    const enrollments = await Enrollment.find(filter).populate('student').populate('course');
    const rows = enrollments
      .filter((e) => e.student && e.course) // defensive: never show dangling references
      .map(toDto)
      .sort((a, b) => a.student.name.localeCompare(b.student.name));
    res.json(rows);
  })
);

// POST /api/enrollments  { studentId: <student _id>, courseId: <course _id> }
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const { studentId, courseId } = req.body || {};
    if (!studentId || !courseId) throw new HttpError(400, 'Both a student and a course must be selected');
    assertObjectId(studentId, 'student id');
    assertObjectId(courseId, 'course id');

    const [student, course] = await Promise.all([Student.findById(studentId), Course.findById(courseId)]);
    if (!student) throw new HttpError(404, 'Selected student does not exist');
    if (!course) throw new HttpError(404, 'Selected course does not exist');

    if (await Enrollment.exists({ student: student._id, course: course._id })) {
      throw new HttpError(409, `${student.name} is already enrolled in ${course.courseId}`);
    }

    const enrollment = await Enrollment.create({ student: student._id, course: course._id });
    res.status(201).json({
      message: `${student.name} enrolled in ${course.courseId}`,
      enrollment: { id: enrollment.id, createdAt: enrollment.createdAt, student: student.toJSON(), course: course.toJSON() },
    });
  })
);

// DELETE /api/enrollments/:id -> drop a single enrollment
router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id, 'enrollment id');
    const enrollment = await Enrollment.findByIdAndDelete(req.params.id);
    if (!enrollment) throw new HttpError(404, 'Enrollment not found or already removed');
    res.json({ message: 'Enrollment removed' });
  })
);

module.exports = router;
