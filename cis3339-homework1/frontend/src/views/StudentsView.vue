<script setup>
import { computed, onMounted, ref } from 'vue';
import SectionCard from '@/components/SectionCard.vue';
import StudentForm from '@/components/StudentForm.vue';
import StudentSearch from '@/components/StudentSearch.vue';
import StudentTable from '@/components/StudentTable.vue';
import StatusMessage from '@/components/StatusMessage.vue';
import { useStudentsStore } from '@/stores/students';
import { useNotificationsStore } from '@/stores/notifications';

const students = useStudentsStore();
const notifications = useNotificationsStore();
const busyId = ref('');

// Show search results after a search, otherwise the full student list.
const showingSearch = computed(() => students.hasSearched);
const rows = computed(() => (showingSearch.value ? students.searchResults : students.sortedStudents));
const loading = computed(() => (showingSearch.value ? students.searching : students.loading));
const error = computed(() => (showingSearch.value ? students.searchError : students.error));
const title = computed(() => (showingSearch.value ? 'Search results' : 'All students'));
const description = computed(() =>
  showingSearch.value
    ? `${rows.value.length} match${rows.value.length === 1 ? '' : 'es'} for “${students.searchTerm}”`
    : `${students.count} student${students.count === 1 ? '' : 's'} on record`
);

onMounted(() => students.fetchAll());

function retry() {
  return showingSearch.value ? students.search(students.searchTerm) : students.fetchAll();
}

async function remove(student) {
  if (!window.confirm(`Delete student ${student.name} (${student.studentId})? Their enrollments will also be removed.`)) {
    return;
  }
  busyId.value = student.id;
  try {
    const { enrollmentsRemoved } = await students.deleteStudent(student.id);
    const extra = enrollmentsRemoved ? ` ${enrollmentsRemoved} enrollment(s) removed.` : '';
    notifications.success(`Student ${student.name} deleted.${extra}`);
  } catch (err) {
    notifications.error(err.message);
    if (err.status === 404) students.fetchAll();
  } finally {
    busyId.value = '';
  }
}
</script>

<template>
  <div class="page">
    <header class="page__header">
      <h1>Students</h1>
      <p class="muted">Add, search for, and delete students.</p>
    </header>

    <div class="grid grid--2">
      <SectionCard title="Add a Student" description="All fields are required.">
        <StudentForm />
      </SectionCard>
      <SectionCard title="Search for a Student">
        <StudentSearch />
      </SectionCard>
    </div>

    <SectionCard :title="title" :description="description">
      <StatusMessage v-if="loading" type="loading" message="Loading students…" />
      <StatusMessage v-else-if="error" type="error" :message="error" retryable @retry="retry" />
      <StatusMessage
        v-else-if="!rows.length"
        type="empty"
        :message="showingSearch ? 'Cannot find a student matching your search.' : 'No students yet. Add one above.'"
      />
      <StudentTable v-else :students="rows" :caption="title" :busy-id="busyId" @action="remove" />
    </SectionCard>
  </div>
</template>
