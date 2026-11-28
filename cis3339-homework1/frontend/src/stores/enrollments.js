import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { enrollmentsApi } from '@/api/client';
import { useCoursesStore } from './courses';

/** Enrollment actions and the currently displayed course roster. */
export const useEnrollmentsStore = defineStore('enrollments', () => {
  const rosterCourseId = ref('');
  const roster = ref([]);
  const loading = ref(false);
  const error = ref('');
  const hasLoadedRoster = ref(false);

  const rosterCount = computed(() => roster.value.length);

  async function fetchRoster(courseId) {
    rosterCourseId.value = courseId;
    if (!courseId) {
      roster.value = [];
      hasLoadedRoster.value = false;
      return;
    }
    loading.value = true;
    error.value = '';
    try {
      roster.value = await enrollmentsApi.listByCourse(courseId);
      hasLoadedRoster.value = true;
    } catch (err) {
      error.value = err.message;
      roster.value = [];
    } finally {
      loading.value = false;
    }
  }

  async function enroll(studentId, courseId) {
    const result = await enrollmentsApi.create(studentId, courseId);
    useCoursesStore().adjustEnrollmentCount(courseId, +1);
    if (rosterCourseId.value === courseId) {
      roster.value = [...roster.value, result.enrollment].sort((a, b) => a.student.name.localeCompare(b.student.name));
    }
    return result;
  }

  async function unenroll(enrollment) {
    const result = await enrollmentsApi.remove(enrollment.id);
    roster.value = roster.value.filter((e) => e.id !== enrollment.id);
    useCoursesStore().adjustEnrollmentCount(enrollment.course.id, -1);
    return result;
  }

  // Called by the other stores after cascade deletes on the server.
  function removeStudentLocally(studentId) {
    roster.value = roster.value.filter((e) => e.student.id !== studentId);
  }

  function removeCourseLocally(courseId) {
    if (rosterCourseId.value === courseId) {
      rosterCourseId.value = '';
      roster.value = [];
      hasLoadedRoster.value = false;
    }
  }

  return {
    rosterCourseId,
    roster,
    rosterCount,
    loading,
    error,
    hasLoadedRoster,
    fetchRoster,
    enroll,
    unenroll,
    removeStudentLocally,
    removeCourseLocally,
  };
});
