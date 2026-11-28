<script setup>
import { ref } from 'vue';
import FormField from './FormField.vue';
import { useStudentsStore } from '@/stores/students';

const students = useStudentsStore();
const term = ref(students.searchTerm);
const error = ref('');

function submit() {
  if (!term.value.trim()) {
    error.value = 'Enter a name or student ID to search.';
    return;
  }
  error.value = '';
  students.search(term.value);
}

function clear() {
  term.value = '';
  error.value = '';
  students.clearSearch();
}
</script>

<template>
  <form class="form" role="search" novalidate @submit.prevent="submit">
    <FormField
      v-model="term"
      label="Student name or ID"
      type="search"
      :error="error"
      hint="Partial, case-insensitive name match, or an exact student ID."
    />
    <div class="btn-row">
      <button type="submit" class="btn btn--primary" :disabled="students.searching">
        {{ students.searching ? 'Searching…' : 'Search' }}
      </button>
      <button v-if="students.hasSearched || term" type="button" class="btn btn--ghost" @click="clear">Clear</button>
    </div>
  </form>
</template>
