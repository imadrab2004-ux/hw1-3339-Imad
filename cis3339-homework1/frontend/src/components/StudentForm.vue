<script setup>
import { reactive, ref } from 'vue';
import FormField from './FormField.vue';
import StatusMessage from './StatusMessage.vue';
import { useStudentsStore } from '@/stores/students';
import { useNotificationsStore } from '@/stores/notifications';
import { validateStudent } from '@/utils/validators';

const students = useStudentsStore();
const notifications = useNotificationsStore();

const emptyForm = () => ({ name: '', studentId: '', phone: '', zip: '' });
const form = reactive(emptyForm());
const errors = ref({});
const formError = ref('');
const submitting = ref(false);

async function submit() {
  formError.value = '';
  errors.value = validateStudent(form);
  if (Object.keys(errors.value).length) return;

  submitting.value = true;
  try {
    const { student } = await students.addStudent({ ...form });
    notifications.success(`Student ${student.name} (${student.studentId}) added.`);
    Object.assign(form, emptyForm());
  } catch (err) {
    if (err.status === 409) errors.value = { studentId: err.message };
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
    <FormField v-model="form.name" label="Name" required autocomplete="off" :error="errors.name" />
    <div class="form__row">
      <FormField
        v-model="form.studentId"
        label="Student ID"
        required
        inputmode="numeric"
        :error="errors.studentId"
        hint="Digits only, e.g. 1001"
      />
      <FormField v-model="form.zip" label="ZIP code" required inputmode="numeric" :error="errors.zip" />
    </div>
    <FormField v-model="form.phone" label="Phone" type="tel" required :error="errors.phone" hint="e.g. 555-1234" />
    <button type="submit" class="btn btn--primary" :disabled="submitting">
      {{ submitting ? 'Adding…' : 'Add Student' }}
    </button>
  </form>
</template>
