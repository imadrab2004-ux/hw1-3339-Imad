<script setup>
import { onMounted, ref } from 'vue';
import { useRouter } from 'vue-router';
import SectionCard from '@/components/SectionCard.vue';
import CourseForm from '@/components/CourseForm.vue';
import CourseTable from '@/components/CourseTable.vue';
import StatusMessage from '@/components/StatusMessage.vue';
import { useCoursesStore } from '@/stores/courses';
import { useNotificationsStore } from '@/stores/notifications';

const courses = useCoursesStore();
const notifications = useNotificationsStore();
const router = useRouter();
const busyId = ref('');

onMounted(() => courses.fetchAll());

async function remove(course) {
  const enrolled = course.enrollmentCount
    ? ` ${course.enrollmentCount} enrollment(s) in this course will also be removed.`
    : '';
  if (!window.confirm(`Delete course ${course.courseId} — ${course.name}?${enrolled}`)) return;

  busyId.value = course.id;
  try {
    const { enrollmentsRemoved } = await courses.deleteCourse(course.id);
    const extra = enrollmentsRemoved ? ` ${enrollmentsRemoved} enrollment(s) removed.` : '';
    notifications.success(`Course ${course.courseId} deleted.${extra}`);
  } catch (err) {
    notifications.error(err.message);
    if (err.status === 404) courses.fetchAll();
  } finally {
    busyId.value = '';
  }
}

function viewRoster(course) {
  router.push({ name: 'enrollments', query: { course: course.id } });
}
</script>

<template>
  <div class="page">
    <header class="page__header">
      <h1>Courses</h1>
      <p class="muted">Add, list, and delete courses.</p>
    </header>

    <div class="grid grid--sidebar">
      <SectionCard title="Add a Course" description="Course IDs are unique (case-insensitive).">
        <CourseForm />
      </SectionCard>

      <SectionCard title="All Courses" :description="`${courses.count} course${courses.count === 1 ? '' : 's'}`">
        <template #actions>
          <button type="button" class="btn btn--ghost btn--sm" :disabled="courses.loading" @click="courses.fetchAll()">
            Refresh
          </button>
        </template>
        <StatusMessage v-if="courses.loading && !courses.count" type="loading" message="Loading courses…" />
        <StatusMessage v-else-if="courses.error" type="error" :message="courses.error" retryable @retry="courses.fetchAll()" />
        <StatusMessage v-else-if="!courses.count" type="empty" message="No courses yet. Add one to get started." />
        <CourseTable v-else :courses="courses.sortedCourses" :busy-id="busyId" @delete="remove" @view-roster="viewRoster" />
      </SectionCard>
    </div>
  </div>
</template>
