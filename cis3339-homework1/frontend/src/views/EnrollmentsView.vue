<script setup>
import { computed, onMounted } from 'vue';
import { useRoute } from 'vue-router';
import SectionCard from '@/components/SectionCard.vue';
import EnrollmentForm from '@/components/EnrollmentForm.vue';
import CourseRoster from '@/components/CourseRoster.vue';
import StatusMessage from '@/components/StatusMessage.vue';
import { useStudentsStore } from '@/stores/students';
import { useCoursesStore } from '@/stores/courses';
import { useEnrollmentsStore } from '@/stores/enrollments';

const route = useRoute();
const students = useStudentsStore();
const courses = useCoursesStore();
const enrollments = useEnrollmentsStore();

const loading = computed(() => (students.loading && !students.loaded) || (courses.loading && !courses.loaded));
const loadError = computed(() => students.error || courses.error);

async function load() {
  // Always refresh so dropdowns reflect the latest data in MongoDB.
  await Promise.all([students.fetchAll(), courses.fetchAll()]);
}

onMounted(async () => {
  await load();
  // Opened via "Roster" on the Courses page: /enrollments?course=<id>
  const courseId = route.query.course;
  if (typeof courseId === 'string' && courses.byId.has(courseId)) {
    enrollments.fetchRoster(courseId);
  } else if (enrollments.rosterCourseId && courses.byId.has(enrollments.rosterCourseId)) {
    enrollments.fetchRoster(enrollments.rosterCourseId);
  }
});
</script>

<template>
  <div class="page">
    <header class="page__header">
      <h1>Enrollments</h1>
      <p class="muted">Enroll students in courses and view each course's roster.</p>
    </header>

    <StatusMessage v-if="loading" type="loading" message="Loading students and courses…" />
    <StatusMessage v-else-if="loadError" type="error" :message="loadError" retryable @retry="load" />

    <div v-else class="grid grid--sidebar">
      <SectionCard title="Enroll Student in Course">
        <EnrollmentForm />
      </SectionCard>
      <SectionCard title="Students in Course">
        <CourseRoster />
      </SectionCard>
    </div>
  </div>
</template>
