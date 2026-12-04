import axios from 'axios'
import { useOfflineStore } from '../stores/offline'

const http = axios.create({
  baseURL: import.meta.env.VITE_API_BASE || '',
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
})

function toError(e) {
  const data = e.response?.data || {}
  const error = new Error(
    data.message ||
    (data.errors && Object.values(data.errors).flat().join(' ')) ||
    'Something went wrong'
  )
  error.status = e.response?.status
  error.errors = data.errors || {}
  return error
}

/**
 * Submit a form online or queue it when offline.
 *
 * @param {string} endpoint  API path, e.g. '/api/reports'
 * @param {object} data      Form payload
 * @param {object} opts
 * @param {boolean} [opts.csrf]  Fetch the Sanctum CSRF cookie first (default true)
 * @returns {Promise<{queued: boolean, data?: object}>}
 */
export async function submitWithFallback(endpoint, data, { csrf = true } = {}) {
  const offline = useOfflineStore()

  if (!offline.online) {
    await offline.enqueue(endpoint, data)
    return { queued: true }
  }

  try {
    if (csrf) await http.get('/sanctum/csrf-cookie')
    const { data: res } = await http.post(endpoint, data)
    return { queued: false, data: res }
  } catch (e) {
    // Network-level failure while "online" (server down, mid-flight drop):
    // fall back to the queue so the user's input isn't lost.
    if (!e.response) {
      await offline.enqueue(endpoint, data)
      return { queued: true }
    }
    throw toError(e)
  }
}
