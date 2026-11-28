import { ref } from 'vue';
import { defineStore } from 'pinia';

/** App-wide toast messages (success / error / info), shown by <ToastStack>. */
export const useNotificationsStore = defineStore('notifications', () => {
  const toasts = ref([]);
  let nextId = 1;

  function dismiss(id) {
    toasts.value = toasts.value.filter((t) => t.id !== id);
  }

  function notify(message, type = 'info', timeout = 4500) {
    const id = nextId++;
    // Keep at most 3 on screen so they never cover the page.
    toasts.value = [...toasts.value, { id, message, type }].slice(-3);
    if (timeout) setTimeout(() => dismiss(id), timeout);
    return id;
  }

  const success = (message) => notify(message, 'success');
  const error = (message) => notify(message, 'error', 7000);

  return { toasts, notify, success, error, dismiss };
});
