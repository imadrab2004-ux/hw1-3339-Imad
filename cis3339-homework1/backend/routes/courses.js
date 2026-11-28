const express = require('express');
const Course = require('../models/Course');
const Enrollment = require('../models/Enrollment');
const { HttpError, asyncHandler, assertObjectId } = require('../lib/errors');

const router = express.Router();

const asTrimmedString = (value) => (value === undefined || value === null ? '' : String(value).trim());

// GET /api/courses -> all courses with their enrollment counts
router.get(
  '/',
  asyncHandler(async (req, res) => {
    const [courses, counts] = await Promise.all([
      Course.find().sort({ courseId: 1 }),
      Enrollment.aggregate([{ $group: { _id: '$course', count: { $sum: 1 } } }]),
    ]);
    const countByCourse = new Map(counts.map((c) => [c._id.toString(), c.count]));
    res.json(courses.map((course) => ({ ...course.toJSON(), enrollmentCount: countByCourse.get(course.id) || 0 })));
  })
);

// POST /api/courses  { courseId, name }
router.post(
  '/',
  asyncHandler(async (req, res) => {
    const body = req.body || {};
    const courseId = Course.normalizeCourseId(asTrimmedString(body.courseId));
    const name = asTrimmedString(body.name);

    const missing = [!courseId && 'Course ID', !name && 'Course name'].filter(Boolean);
    if (missing.length) {
      throw new HttpError(400, `Required field(s) missing: ${missing.join(', ')}`);
    }

    if (await Course.exists({ courseId })) {
      throw new HttpError(409, `Course ${courseId} already exists`);
    }

    const course = await Course.create({ courseId, name });
    res.status(201).json({ message: 'Course added successfully', course: { ...course.toJSON(), enrollmentCount: 0 } });
  })
);

// DELETE /api/courses/:id  -> also removes all enrollments in the course
router.delete(
  '/:id',
  asyncHandler(async (req, res) => {
    assertObjectId(req.params.id, 'course id');
    const course = await Course.findByIdAndDelete(req.params.id);
    if (!course) throw new HttpError(404, 'Course not found or already deleted');

    const { deletedCount } = await Enrollment.deleteMany({ course: course._id });
    res.json({ message: 'Course deleted successfully', course, enrollmentsRemoved: deletedCount });
  })
);

module.exports = router;
