<script setup>
import { toasts, dismiss } from '../services/toast'
</script>

<template>
  <div class="toast-stack" aria-live="polite">
    <TransitionGroup name="toast">
      <div v-for="t in toasts" :key="t.id" class="toast-item" :class="`toast-${t.type}`" role="status">
        <i class="bi toast-icon" :class="t.icon"></i>
        <span class="toast-msg">{{ t.message }}</span>
        <button class="toast-close" aria-label="Dismiss" @click="dismiss(t.id)">
          <i class="bi bi-x-lg"></i>
        </button>
      </div>
    </TransitionGroup>
  </div>
</template>

<style scoped>
.toast-stack {
  position: fixed;
  top: 1rem;
  right: 1rem;
  z-index: 2000;
  display: flex;
  flex-direction: column;
  gap: 0.6rem;
  max-width: min(380px, calc(100vw - 2rem));
  pointer-events: none;
}

.toast-item {
  pointer-events: auto;
  display: flex;
  align-items: flex-start;
  gap: 0.65rem;
  padding: 0.8rem 1rem;
  border-radius: 0.75rem;
  background: #fff;
  box-shadow: 0 8px 28px rgba(16, 42, 0.18), 0 2px 6px rgba(16, 42, 42, 0.08);
  border-left: 4px solid;
  font-size: 0.9rem;
}

.toast-icon {
  font-size: 1.1rem;
  line-height: 1.3;
  flex-shrink: 0;
}

.toast-msg {
  flex-grow: 1;
  color: #12312f;
  font-weight: 500;
}

.toast-close {
  border: 0;
  background: transparent;
  color: #8aa5a2;
  padding: 0 0 0 0.25rem;
  line-height: 1.2;
  font-size: 0.72rem;
}

.toast-close:hover {
  color: #12312f;
}

.toast-success {
  border-color: #1b9e8f;
}

.toast-success .toast-icon {
  color: #1b9e8f;
}

.toast-error {
  border-color: #d84a4a;
}

.toast-error .toast-icon {
  color: #d84a4a;
}

.toast-info {
  border-color: #3d7dd8;
}

.toast-info .toast-icon {
  color: #3d7dd8;
}

/* Enter / leave animations */
.toast-enter-active,
.toast-leave-active {
  transition: all 0.28s ease;
}

.toast-enter-from {
  opacity: 0;
  transform: translateX(24px);
}

.toast-leave-to {
  opacity: 0;
  transform: translateX(24px);
}
</style>
