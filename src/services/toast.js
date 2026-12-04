import { reactive } from 'vue'

/* Tiny global toast bus — call notify() from anywhere. */
export const toasts = reactive([])
let nextId = 1

const ICONS = {
  success: 'bi-check-circle-fill',
  error: 'bi-exclamation-triangle-fill',
  info: 'bi-info-circle-fill',
}

/**
 * Show a toast.
 * @param {string} message
 * @param {'success'|'error'|'info'} [type]
 * @param {number} [duration] ms before auto-dismiss
 */
export function notify(message, type = 'success', duration = 4000) {
  const id = nextId++
  toasts.push({ id, message, type, icon: ICONS[type] || ICONS.info })
  if (duration > 0) setTimeout(() => dismiss(id), duration)
  return id
}

export function dismiss(id) {
  const idx = toasts.findIndex((t) => t.id === id)
  if (idx !== -1) toasts.splice(idx, 1)
}
