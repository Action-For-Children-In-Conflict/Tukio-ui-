import { defineStore } from 'pinia'
import { api } from '../services/api'

const TOKEN_KEY = 'tukio_token'
const USER_KEY = 'tukio_user'

function getStoredUser() {
  try {
    return JSON.parse(localStorage.getItem(USER_KEY))
  } catch {
    return null
  }
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    token: localStorage.getItem(TOKEN_KEY) || null,
    user: getStoredUser(),
  }),
  getters: {
    isAuthenticated: (state) => !!state.token,
  },
  actions: {
    setAuth(token, user = null) {
      this.token = token
      this.user = user
      localStorage.setItem(TOKEN_KEY, token)
      if (user) localStorage.setItem(USER_KEY, JSON.stringify(user))
      else localStorage.removeItem(USER_KEY)
    },
    clearAuth() {
      this.token = null
      this.user = null
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(USER_KEY)
    },
    async login(credentials) {
      const data = await api.login(credentials)
      const token = data.token || data.access_token || data.plainTextToken
      this.setAuth(token, data.user || null)
      return data
    },
    async register(payload) {
      const data = await api.register(payload)
      const token = data.token || data.access_token || data.plainTextToken
      this.setAuth(token, data.user || null)
      return data
    },
    async logout() {
      try {
        if (this.token) await api.logout(this.token)
      } finally {
        this.clearAuth()
      }
    },
  },
})
