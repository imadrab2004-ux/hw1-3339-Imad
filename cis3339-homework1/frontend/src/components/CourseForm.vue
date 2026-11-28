<script setup>
import { reactive, ref } from 'vue';
import FormField from './FormField.vue';
import StatusMessage from './StatusMessage.vue';
import { useCoursesStore } from '@/stores/courses';
import { useNotificationsStore } from '@/stores/notifications';
import { validateCourse } from '@/utils/validators';

const courses = useCoursesStore();
const notifications = useNotificationsStore();

const form = reactive({ courseId: '', name: '' });
const errors = ref({});
const formError = ref('');
const submitting = ref(false);

async function submit() {
  formError.value = '';
  errors.value = validateCourse(form);
  if (Object.keys(errors.value).length) return;

  submitting.value = true;
  try {
    const { course } = await courses.addCourse({ ...form });
    notifications.success(`Course ${course.courseId} added.`);
    form.courseId = '';
    form.name = '';
  } catch (err) {
    if (err.status === 409) errors.value = { courseId: err.message };
    else if (err.details) errors.value = err.details;
    else formError.value = err.message;
  } finally {
    submitting.value = false;
  }
}
</script>

<template>
  <form class="form" novalidate @submit.prevent="submit">
    <StatusMessage v-if="formError" type="error" :message="formError" />
    <FormField
      v-model="form.courseId"
      label="Course ID"
      required
      autocomplete="off"
      :error="errors.courseId"
      hint="e.g. CIS 3339"
    />
    <FormField
      v-model="form.name"
      label="Course name"
      required
      autocomplete="off"
      :error="errors.name"
      hint="e.g. Enterprise Applications Development"
    />
    <button type="submit" class="btn btn--primary" :disabled="submitting">
      {{ submitting ? 'Adding…' : 'Add Course' }}
    </button>
  </form>
</template>
