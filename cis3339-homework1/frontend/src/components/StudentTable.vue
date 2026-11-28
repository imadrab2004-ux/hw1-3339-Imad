<script setup>
defineProps({
  students: { type: Array, required: true },
  caption: { type: String, required: true },
  /** id of the row currently being deleted (disables its button) */
  busyId: { type: String, default: '' },
  /** Label for the row action; omit to hide the action column. */
  actionLabel: { type: String, default: 'Delete' },
  showAction: { type: Boolean, default: true },
});

defineEmits(['action']);
</script>

<template>
  <div class="table-wrap">
    <table class="table">
      <caption class="sr-only">{{ caption }}</caption>
      <thead>
        <tr>
          <th scope="col">Name</th>
          <th scope="col">ID</th>
          <th scope="col">Phone</th>
          <th scope="col">ZIP</th>
          <th v-if="showAction" scope="col"><span class="sr-only">Actions</span></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="student in students" :key="student.id">
          <td data-label="Name">{{ student.name }}</td>
          <td data-label="ID">{{ student.studentId }}</td>
          <td data-label="Phone">{{ student.phone }}</td>
          <td data-label="ZIP">{{ student.zip }}</td>
          <td v-if="showAction" class="table__action">
            <button
              type="button"
              class="btn btn--danger btn--sm"
              :disabled="busyId === student.id"
              :aria-label="`${actionLabel} ${student.name}`"
              @click="$emit('action', student)"
            >
              {{ busyId === student.id ? 'Working…' : actionLabel }}
            </button>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
