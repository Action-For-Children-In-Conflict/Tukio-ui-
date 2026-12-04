<script setup>
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import AppHeader from '../components/AppHeader.vue'
import AppFooter from '../components/AppFooter.vue'

const router = useRouter()
const auth = useAuthStore()

const form = reactive({ email: '', password: '' })
const loading = ref(false)
const error = ref('')
const errors = ref({})
const showPassword = ref(false)

async function submit() {
  error.value = ''
  errors.value = {}
  loading.value = true
  try {
    await auth.login(form)
    router.push('/dashboard')
  } catch (e) {
    error.value = e.message
    errors.value = e.errors || {}
  } finally {
    loading.value = false
  }
}
</script>

<template>
  <div class="auth-wrap">
    <AppHeader />
    <section class="auth-page">
    <div>
      <form class="auth-card" @submit.prevent="submit">
        <div class="auth-icon"><i class="bi bi-shield-lock-fill"></i></div>
        <p class="auth-brand">tukio<span class="dot">.</span></p>
        <h1 class="text-center">Field Champion Login</h1>
        <p class="auth-sub text-center">Secure access to your assigned caseload</p>

      <div v-if="error" class="alert" role="alert">{{ error }}</div>

      <label class="field">
        <span>Email</span>
        <input v-model="form.email" :class="{ invalid: errors.email }" type="email"  autocomplete="email" placeholder="you@example.com" />
        <small v-if="errors.email" class="field-error">{{ errors.email[0] }}</small>
      </label>

      <label class="field">
        <span>Password</span>
        <div class="pw-wrap">
          <input
            v-model="form.password"
            :class="{ invalid: errors.password }"
            :type="showPassword ? 'text' : 'password'"
            autocomplete="current-password"
            placeholder="••••"
          />
          <button
            type="button"
            class="pw-toggle"
            :aria-label="showPassword ? 'Hide password' : 'Show password'"
            @click="showPassword = !showPassword"
          >
            {{ showPassword ? 'Hide' : 'Show' }}
          </button>
        </div>
        <small v-if="errors.password" class="field-error">{{ errors.password[0] }}</small>
      </label>

      <button class="btn btn-primary" type="submit" :disabled="loading">
        {{ loading ? 'Logging in…' : 'Login' }}
      </button>

      <p class="auth-alt">
        Don't have an account? <RouterLink to="/register">Register</RouterLink>
      </p>
    </form>
    <p class="auth-note">
      <i class="bi bi-lock-fill me-1"></i>Authorised personnel only. All access is logged and
      role-restricted.
    </p>
    </div>
    </section>
    <AppFooter />
  </div>
</template>
