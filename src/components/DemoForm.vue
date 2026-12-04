<script setup>
import { reactive, ref } from 'vue'
import { submitWithFallback } from '../services/formSubmit'
import { useOfflineStore } from '../stores/offline'

const offline = useOfflineStore()

const form = reactive({ title: '', body: '' })
const loading = ref(false)
const error = ref('')
const status = ref(null) // { queued } | { queued: false }

async function submit() {
  error.value = ''
  status.value = null
  loading.value = true
  try {
    const result = await submitWithFallback('/api/forms', { ...form })
    if (result.queued) {
      status.value = { queued: true }
      form.title = ''
      form.body = ''
    } else {
      status.value = { queued: false }
      form.title = ''
      form.body = ''
    }
  } catch (e) {
    error.value = e.message
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <section class="demo-form">
    <h2>Submit a form</h2>
    <p class="demo-hint">
      Works offline too — submissions are queued and sent automatically when
      you're back online.
    </p>

    <div v-if="status?.queued" class="notice notice-queued">
      Saved offline. It will be sent automatically when connection returns
      ({{ offline.pending }} pending).
    </div>
    <div v-else-if="status" class="notice notice-sent">Form submitted successfully.</div>
    <div v-if="error" class="alert" role="alert">{{ error }}</div>

    <form class="auth-card" @submit.prevent="submit">
      <label class="field">
        <span>Title</span>
        <input v-model="form.title" type="text" required placeholder="Report title" />
      </label>
      <label class="field">
        <span>Details</span>
        <textarea v-model="form.body" rows="4" placeholder="What happened?"></textarea>
      </label>
      <button class="btn btn-primary btn-block" type="submit" :disabled="loading">
        {{ loading ? 'Sending…' : offline.online ? 'Submit' : 'Save offline' }}
      </button>
    </form>
  </section>
</template>
