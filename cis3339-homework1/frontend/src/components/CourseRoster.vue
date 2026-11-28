<script setup>
import { computed, ref, watch } from 'vue';
import FormField from './FormField.vue';
import StatusMessage from './StatusMessage.vue';
import StudentTable from './StudentTable.vue';
import { useCoursesStore } from '@/stores/courses';
import { useEnrollmentsStore } from '@/stores/enrollments';
import { useNotificationsStore } from '@/stores/notifications';

const courses = useCoursesStore();
const enrollments = useEnrollmentsStore();
const notifications = useNotificationsStore();

const selectedCourseId = ref(enrollments.rosterCourseId);
const selectError = ref('');
const busyId = ref('');

const courseOptions = computed(() =>
  courses.sortedCourses.map((c) => ({ value: c.id, label: `${c.name} (${c.courseId})` }))
);
const shownCourse = computed(() => courses.byId.get(enrollments.rosterCourseId));
// Flatten enrollments into student rows, keeping a reference to the enrollment for "Unenroll".
const rows = computed(() => enrollments.roster.map((e) => ({ ...e.student, enrollment: e })));

function listStudents() {
  if (!selectedCourseId.value) {
    selectError.value = 'Please select a course.';
    return;
  }
  selectError.value = '';
  enrollments.fetchRoster(selectedCourseId.value);
}

async function unenroll(row) {
  const course = shownCourse.value;
  if (!window.confirm(`Remove ${row.name} from ${course?.courseId ?? 'this course'}?`)) return;
  busyId.value = row.id;
  try {
    await enrollments.unenroll(row.enrollment);
    notifications.success(`${row.name} removed from ${course?.courseId ?? 'the course'}.`);
  } catch (err) {
    notifications.error(err.message);
  } finally {
    busyId.value = '';
  }
}

// Keep the dropdown in sync when the roster is opened from elsewhere (e.g. the Courses page)
// or cleared because its course was deleted.
watch(
  () => enrollments.rosterCourseId,
  (id) => {
    selectedCourseId.value = id;
  }
);
</script>

<template>
  <div class="stack">
    <form class="form form--inline" novalidate @submit.prevent="listStudents">
      <FormField
        v-model="selectedCourseId"
        label="Course"
        :options="courseOptions"
        placeholder-option="-- Select Course --"
        :error="selectError"
        :disabled="!courses.count"
      />
      <button type="submit" class="btn btn--primary" :disabled="!courses.count || enrollments.loading">
        List Students
      </button>
    </form>

    <StatusMessage v-if="enrollments.loading" type="loading" message="Loading enrolled students…" />
    <StatusMessage
      v-else-if="enrollments.error"
      type="error"
      :message="enrollments.error"
      retryable
      @retry="listStudents"
    />
    <template v-else-if="enrollments.hasLoadedRoster && shownCourse">
      <p class="muted" aria-live="polite">
        <strong>{{ shownCourse.courseId }}</strong> — {{ shownCourse.name }}:
        {{ enrollments.rosterCount }} student{{ enrollments.rosterCount === 1 ? '' : 's' }} enrolled
      </p>
      <StatusMessage v-if="!enrollments.rosterCount" type="empty" message="No students are enrolled in this course yet." />
      <StudentTable
        v-else
        :students="rows"
        :caption="`Students enrolled in ${shownCourse.courseId}`"
        action-label="Unenroll"
        :busy-id="busyId"
        @action="unenroll"
      />
    </template>
    <StatusMessage v-else-if="courses.count" type="info" message="Select a course and choose “List Students”." />
  </div>
</template>
