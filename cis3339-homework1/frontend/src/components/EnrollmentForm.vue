<script setup>
import { computed, ref } from 'vue';
import FormField from './FormField.vue';
import StatusMessage from './StatusMessage.vue';
import { useStudentsStore } from '@/stores/students';
import { useCoursesStore } from '@/stores/courses';
import { useEnrollmentsStore } from '@/stores/enrollments';
import { useNotificationsStore } from '@/stores/notifications';

const students = useStudentsStore();
const courses = useCoursesStore();
const enrollments = useEnrollmentsStore();
const notifications = useNotificationsStore();

const studentId = ref('');
const courseId = ref('');
const errors = ref({});
const formError = ref('');
const submitting = ref(false);

// Dropdown options come from data loaded from the backend (never hard-coded).
const studentOptions = computed(() =>
  students.sortedStudents.map((s) => ({ value: s.id, label: `${s.name} (${s.studentId})` }))
);
const courseOptions = computed(() =>
  courses.sortedCourses.map((c) => ({ value: c.id, label: `${c.name} (${c.courseId})` }))
);
const missingData = computed(() => !students.count || !courses.count);

async function submit() {
  formError.value = '';
  errors.value = {};
  if (!studentId.value) errors.value.student = 'Please select a student.';
  if (!courseId.value) errors.value.course = 'Please select a course.';
  if (Object.keys(errors.value).length) return;

  submitting.value = true;
  try {
    const { message } = await enrollments.enroll(studentId.value, courseId.value);
    notifications.success(`${message}.`);
    studentId.value = '';
  } catch (err) {
    formError.value = err.message;
    // A 404 means the student/course was deleted elsewhere: refresh the dropdowns.
    if (err.status === 404) {
      students.fetchAll();
      courses.fetchAll();
    }
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <form class="form" novalidate @submit.prevent="submit">
    <StatusMessage v-if="missingData" type="empty">
      You need at least one student and one course before enrolling.
      <RouterLink v-if="!students.count" to="/students">Add a student</RouterLink>
      <template v-if="!students.count && !courses.count"> · </template>
      <RouterLink v-if="!courses.count" to="/courses">Add a course</RouterLink>
    </StatusMessage>
    <StatusMessage v-if="formError" type="error" :message="formError" />

    <FormField
      v-model="studentId"
      label="Student"
      required
      :options="studentOptions"
      placeholder-option="-- Select Student --"
      :error="errors.student"
      :disabled="!students.count"
    />
    <FormField
      v-model="courseId"
      label="Course"
      required
      :options="courseOptions"
      placeholder-option="-- Select Course --"
      :error="errors.course"
      :disabled="!courses.count"
    />
    <button type="submit" class="btn btn--primary" :disabled="submitting || missingData">
      {{ submitting ? 'Enrolling…' : 'Enroll Student' }}
    </button>
  </form>
</template>
