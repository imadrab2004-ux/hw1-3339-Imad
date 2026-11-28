const mongoose = require('mongoose');

/** Normalizes "cis   3339" -> "CIS 3339" so duplicates are caught regardless of spacing/case. */
function normalizeCourseId(value) {
  return typeof value === 'string' ? value.trim().replace(/\s+/g, ' ').toUpperCase() : value;
}

const courseSchema = new mongoose.Schema(
  {
    courseId: {
      type: String,
      required: [true, 'Course ID is required'],
      set: normalizeCourseId,
      match: [/^[A-Z0-9][A-Z0-9 \-]{0,19}$/, 'Course ID may contain letters, digits, spaces and dashes (max 20), e.g. CIS 3339'],
      unique: true,
    },
    name: {
      type: String,
      required: [true, 'Course name is required'],
      trim: true,
      maxlength: [120, 'Course name must be 120 characters or fewer'],
    },
  },
  { timestamps: true }
);

courseSchema.set('toJSON', {
  versionKey: false,
  transform: (_doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    return ret;
  },
});

const Course = mongoose.model('Course', courseSchema);
Course.normalizeCourseId = normalizeCourseId;

module.exports = Course;
