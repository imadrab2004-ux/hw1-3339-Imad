import { computed, ref } from 'vue';
import { defineStore } from 'pinia';
import { studentsApi } from '@/api/client';
import { useEnrollmentsStore } from './enrollments';
import { useCoursesStore } from './courses';

/** Students shared by the Students view (table/search) and the Enrollments view (dropdown). */
export const useStudentsStore = defineStore('students', () => {
  const students = ref([]);
  const loading = ref(false);
  const loaded = ref(false);
  const error = ref('');

  const searchTerm = ref('');
  const searchResults = ref([]);
  const searching = ref(false);
  const searchError = ref('');
  const hasSearched = ref(false);

  const count = computed(() => students.value.length);
  const sortedStudents = computed(() =>
    [...students.value].sort((a, b) => a.name.localeCompare(b.name) || a.studentId.localeCompare(b.studentId))
  );

  async function fetchAll() {
    loading.value = true;
    error.value = '';
    try {
      students.value = await studentsApi.list();
      loaded.value = true;
    } catch (err) {
      error.value = err.message;
    } finally {
      loading.value = false;
    }
  }

  /** Loads students only if they have not been loaded yet (used by views on mount). */
  async function ensureLoaded() {
    if (!loaded.value && !loading.value) await fetchAll();
  }

  async function search(term) {
    searchTerm.value = term.trim();
    searching.value = true;
    searchError.value = '';
    try {
      searchResults.value = await studentsApi.list(searchTerm.value);
      hasSearched.value = true;
    } catch (err) {
      searchError.value = err.message;
      searchResults.value = [];
    } finally {
      searching.value = false;
    }
  }

  function clearSearch() {
    searchTerm.value = '';
    searchResults.value = [];
    searchError.value = '';
    hasSearched.value = false;
  }

  /** Throws ApiError on failure so the form can show the message next to the fields. */
  async function addStudent(payload) {
    const { student, message } = await studentsApi.create(payload);
    students.value.push(student);
    return { student, message };
  }

  async function deleteStudent(id) {
    const result = await studentsApi.remove(id);
    students.value = students.value.filter((s) => s.id !== id);
    searchResults.value = searchResults.value.filter((s) => s.id !== id);

    // Keep other views consistent with the server-side cascade delete.
    if (result.enrollmentsRemoved > 0) {
      useEnrollmentsStore().removeStudentLocally(id);
      useCoursesStore().refreshIfLoaded();
    }
    return result;
  }

  return {
    students,
    sortedStudents,
    count,
    loading,
    loaded,
    error,
    searchTerm,
    searchResults,
    searching,
    searchError,
    hasSearched,
    fetchAll,
    ensureLoaded,
    search,
    clearSearch,
    addStudent,
    deleteStudent,
  };
});
