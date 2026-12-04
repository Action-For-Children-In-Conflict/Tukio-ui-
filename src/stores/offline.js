import { defineStore } from 'pinia'
import axios from 'axios'

import { queueDb } from '../services/queueDb'

const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE || '',
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
})

export const useOfflineStore = defineStore('offline', {
  state: () => ({
    online: navigator.onLine,
    pending: 0,
    syncing: false,
    lastError: null,
  }),
  actions: {
    init() {
      window.addEventListener('online', () => this.onConnectivity(true))
      window.addEventListener('offline', () => this.onConnectivity(false))
      this.refreshCount()
      // If the app was loaded while online with items queued (e.g. the
      // browser was closed before sync), try to flush.
      if (this.online && this.pending > 0) this.sync()
    },
    onConnectivity(isOnline) {
      this.online = isOnline
      if (isOnline) this.sync()
    },
    async refreshCount() {
      this.pending = await queueDb.count()
    },
    async enqueue(endpoint, data) {
      await queueDb.add({
        endpoint,
        data,
        createdAt: Date.now(),
        attempts: 0,
      })
      await this.refreshCount()
      if (this.online) this.sync()
    },
    async sync() {
      if (this.syncing || !this.online) return
      this.syncing = true
      this.lastError = null
      try {
        const items = await queueDb.all()
        for (const item of items) {
          try {
            // Sanctum CSRF cookie first, then send the queued payload.
            await http.get('/sanctum/csrf-cookie')
            await http.post(item.endpoint, item.data)
            await queueDb.remove(item.id)
          } catch (e) {
            const status = e.response?.status
            if (status >= 400 && status < 500) {
              // Bad data (e.g. validation failure) — don't retry forever.
              this.lastError = `A queued form was rejected (${status}) and discarded.`
              await queueDb.remove(item.id)
            } else {
              // 5xx / network hiccup — keep for the next retry.
              await queueDb.update({ ...item, attempts: (item.attempts || 0) + 1 })
              break
            }
          }
        }
      } finally {
        this.syncing = false
        await this.refreshCount()
      }
    },
  },
})
