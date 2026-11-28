<script setup>
import { storeToRefs } from 'pinia';
import { useNotificationsStore } from '@/stores/notifications';

const store = useNotificationsStore();
const { toasts } = storeToRefs(store);
</script>

<template>
  <div class="toast-stack" aria-live="polite" aria-atomic="false">
    <TransitionGroup name="toast">
      <div
        v-for="toast in toasts"
        :key="toast.id"
        class="toast"
        :class="`toast--${toast.type}`"
        :role="toast.type === 'error' ? 'alert' : 'status'"
      >
        <span>{{ toast.message }}</span>
        <button type="button" class="toast__close" aria-label="Dismiss notification" @click="store.dismiss(toast.id)">
          ×
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>
