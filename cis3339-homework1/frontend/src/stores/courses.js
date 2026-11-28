import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { coursesApi } from '@/api/client';
import { useEnrollmentsStore } from './enrollments';

/** Courses shared by the Courses view and the Enrollments view (dropdowns). */
export const useCoursesStore = defineStore('courses', () => {
  const courses = ref([]);
  const loading = ref(false);
  const loaded = ref(false);
  const error = ref('');

  const count = computed(() => courses.value.length);
  const sortedCourses = computed(() => [...courses.value].sort((a, b) => a.courseId.localeCompare(b.courseId)));
  const byId = computed(() => new Map(courses.value.map((c) => [c.id, c])));

  async function fetchAll() {
    loading.value = true;
    error.value = '';
    try {
      courses.value = await coursesApi.list();
      loaded.value = true;
    } catch (err) {
      error.value = err.message;
    } finally {
      loading.value = false;
    }
  }

  async function ensureLoaded() {
    if (!loaded.value && !loading.value) await fetchAll();
  }

  /** Re-fetch (for enrollment counts) only if a view has already loaded courses. */
  function refreshIfLoaded() {
    if (loaded.value) fetchAll();
  }

  async function addCourse(payload) {
    const { course, message } = await coursesApi.create(payload);
    courses.value.push(course);
    return { course, message };
  }

  async function deleteCourse(id) {
    const result = await coursesApi.remove(id);
    courses.value = courses.value.filter((c) => c.id !== id);
    useEnrollmentsStore().removeCourseLocally(id);
    return result;
  }

  function adjustEnrollmentCount(courseId, delta) {
    const course = courses.value.find((c) => c.id === courseId);
    if (course) course.enrollmentCount = Math.max(0, (course.enrollmentCount || 0) + delta);
  }

  return {
    courses,
    sortedCourses,
    byId,
    count,
    loading,
    loaded,
    error,
    fetchAll,
    ensureLoaded,
    refreshIfLoaded,
    addCourse,
    deleteCourse,
    adjustEnrollmentCount,
  };
});
