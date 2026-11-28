<script setup>
import { computed } from 'vue';

const props = defineProps({
  /** loading | error | empty | success | info */
  type: { type: String, default: 'info' },
  message: { type: String, default: '' },
  /** Show a "Try again" button (emits `retry`) for error states. */
  retryable: { type: Boolean, default: false },
});

defineEmits(['retry']);

const role = computed(() => (props.type === 'error' ? 'alert' : 'status'));
</script>

<template>
  <div class="status" :class="`status--${type}`" :role="role">
    <span v-if="type === 'loading'" class="spinner" aria-hidden="true"></span>
    <span class="status__text"><slot>{{ message }}</slot></span>
    <button v-if="type === 'error' && retryable" type="button" class="btn btn--ghost btn--sm" @click="$emit('retry')">
      Try again
    </button>
  </div>
</template>
