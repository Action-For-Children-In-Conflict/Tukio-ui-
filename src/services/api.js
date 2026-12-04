import axios from 'axios'

// Uses the Vite dev proxy so requests are same-origin and Sanctum's
// CSRF/session cookies are sent automatically. In production set
// VITE_API_BASE to your API origin and ensure SANCTUM_STATEFUL_DOMAINS
// on the backend includes that origin.
const axiosInstance = axios.create({
  baseURL: import.meta.env.VITE_API_BASE || '',
  withCredentials: true,
  headers: {
    Accept: 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
})

// Sanctum SPA flow: grab the CSRF cookie before any state-changing request.
async function csrfCookie() {
  await axiosInstance.get('/sanctum/csrf-cookie')
}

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

export const api = {
  async login(credentials) {
    await csrfCookie()
    try {
      return (await axiosInstance.post('/api/auth/login', credentials)).data
    } catch (e) {
      throw toError(e)
    }
  },
  async register(payload) {
    await csrfCookie()
    try {
      return (await axiosInstance.post('/api/auth/register', payload)).data
    } catch (e) {
      throw toError(e)
    }
  },
  async logout(token) {
    try {
      return (await axiosInstance.post('/api/auth/logout')).data
    } catch (e) {
      throw toError(e)
    }
  },

  // ---- Locations (public) ----
  async getLocations(params = {}) {
    try {
      return (await axiosInstance.get('/api/locations', { params })).data
    } catch (e) {
      throw toError(e)
    }
  },
  async getLocationOptions(params = {}) {
    try {
      return (await axiosInstance.get('/api/locations/options', { params })).data
    } catch (e) {
      throw toError(e)
    }
  },
  async getLocation(id) {
    try {
      return (await axiosInstance.get(`/api/locations/${id}`)).data
    } catch (e) {
      throw toError(e)
    }
  },

  // ---- Schools (list/detail public; create/update/delete need Admin token) ----
  async getSchools(params = {}) {
    try {
      return (await axiosInstance.get('/api/schools', { params })).data
    } catch (e) {
      throw toError(e)
    }
  },
  async getSchool(id) {
    try {
      return (await axiosInstance.get(`/api/schools/${id}`)).data
    } catch (e) {
      throw toError(e)
    }
  },
  async createSchool(payload) {
    await csrfCookie()
    try {
      return (await axiosInstance.post('/api/schools', payload)).data
    } catch (e) {
      throw toError(e)
    }
  },
  async updateSchool(id, payload) {
    await csrfCookie()
    try {
      return (await axiosInstance.put(`/api/schools/${id}`, payload)).data
    } catch (e) {
      throw toError(e)
    }
  },
  async deleteSchool(id) {
    await csrfCookie()
    try {
      return (await axiosInstance.delete(`/api/schools/${id}`)).data
    } catch (e) {
      throw toError(e)
    }
  },

  // ---- Girls / Beneficiaries (auth:sanctum, role-restricted) ----
  async getGirls(params = {}) {
    try {
      return (await axiosInstance.get('/api/girls', { params })).data
    } catch (e) {
      throw toError(e)
    }
  },
  async getGirl(id) {
    try {
      return (await axiosInstance.get(`/api/girls/${id}`)).data
    } catch (e) {
      throw toError(e)
    }
  },
  async createGirl(payload) {
    await csrfCookie()
    try {
      return (await axiosInstance.post('/api/girls', payload)).data
    } catch (e) {
      throw toError(e)
    }
  },
  async updateGirl(id, payload) {
    await csrfCookie()
    try {
      return (await axiosInstance.put(`/api/girls/${id}`, payload)).data
    } catch (e) {
      throw toError(e)
    }
  },
  async deleteGirl(id) {
    await csrfCookie()
    try {
      return (await axiosInstance.delete(`/api/girls/${id}`)).data
    } catch (e) {
      throw toError(e)
    }
  },
  // Admin/superadmin: assign or unassign a girl's champion
  async assignChampion(girlId, championId) {
    await csrfCookie()
    try {
      return (await axiosInstance.patch(`/api/girls/${girlId}/champion`, {
        champion_id: championId,
      })).data
    } catch (e) {
      throw toError(e)
    }
  },
  // ---- Consent Forms (Admin/superadmin, multipart + signed download URLs) ----
  async getConsentForms(params = {}) {
    try {
      return (await axiosInstance.get('/api/consent-forms', { params })).data
    } catch (e) {
      throw toError(e)
    }
  },
  async getConsentForm(id) {
    try {
      return (await axiosInstance.get(`/api/consent-forms/${id}`)).data
    } catch (e) {
      throw toError(e)
    }
  },
  async createConsentForm(formData) {
    await csrfCookie()
    try {
      return (await axiosInstance.post('/api/consent-forms', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })).data
    } catch (e) {
      throw toError(e)
    }
  },
  async updateConsentForm(id, formData, method = 'post') {
    await csrfCookie()
    try {
      // Laravel only accepts multipart on POST; use _method spoofing for PATCH
      if (method === 'patch') formData.append('_method', 'PATCH')
      return (await axiosInstance.post(`/api/consent-forms/${id}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })).data
    } catch (e) {
      throw toError(e)
    }
  },
  async deleteConsentForm(id) {
    await csrfCookie()
    try {
      return (await axiosInstance.delete(`/api/consent-forms/${id}`)).data
    } catch (e) {
      throw toError(e)
    }
  },
  // Fetch a private document (e.g. a signed consent-form download URL) with the
  // same auth context as the rest of the API: session cookies + Bearer token.
  async downloadFile(url) {
    const token = localStorage.getItem('tukio_token')
    try {
      return await axiosInstance.get(url, {
        responseType: 'blob',
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      })
    } catch (e) {
      throw toError(e)
    }
  },

  // Admin/superadmin/moderator: list community champions for the assign dropdown
  async getChampions() {
    try {
      return (await axiosInstance.get('/api/auth/champions')).data
    } catch (e) {
      throw toError(e)
    }
  },
}
