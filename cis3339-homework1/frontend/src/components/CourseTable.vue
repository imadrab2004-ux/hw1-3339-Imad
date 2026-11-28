<script setup>
defineProps({
  courses: { type: Array, required: true },
  busyId: { type: String, default: '' },
});

defineEmits(['delete', 'view-roster']);
</script>

<template>
  <div class="table-wrap">
    <table class="table">
      <caption class="sr-only">All courses</caption>
      <thead>
        <tr>
          <th scope="col">Course ID</th>
          <th scope="col">Course name</th>
          <th scope="col" class="num">Enrolled</th>
          <th scope="col"><span class="sr-only">Actions</span></th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="course in courses" :key="course.id">
          <td data-label="Course ID"><strong>{{ course.courseId }}</strong></td>
          <td data-label="Course name">{{ course.name }}</td>
          <td data-label="Enrolled" class="num">{{ course.enrollmentCount ?? 0 }}</td>
          <td class="table__action">
            <div class="btn-row btn-row--end">
              <button
                type="button"
                class="btn btn--ghost btn--sm"
                :aria-label="`View students enrolled in ${course.courseId}`"
                @click="$emit('view-roster', course)"
              >
                Roster
              </button>
              <button
                type="button"
                class="btn btn--danger btn--sm"
                :disabled="busyId === course.id"
                :aria-label="`Delete course ${course.courseId}`"
                @click="$emit('delete', course)"
              >
                {{ busyId === course.id ? 'Deleting…' : 'Delete' }}
              </button>
            </div>
          </td>
        </tr>
      </tbody>
    </table>
  </div>
</template>
