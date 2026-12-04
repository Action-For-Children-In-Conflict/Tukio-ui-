<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { useAuthStore } from '../stores/auth'
import { api } from '../services/api'
import { notify } from '../services/toast'

const auth = useAuthStore()
const isAdmin = computed(() => ['Admin', 'superadmin', 'admin'].includes(auth.user?.role || ''))

/* ---------- List state ---------- */
const filters = ref({ girl_id: '', status: '', search: '', per_page: 25 })
const forms = ref([])
const pagination = ref(null)
const loading = ref(false)
const error = ref('')
const page = ref(1)

function parsePaged(data) {
  let rows = []
  let meta = null
  if (Array.isArray(data)) rows = data
  else if (Array.isArray(data?.data)) {
    rows = data.data
    meta = data.meta || data.pagination || (data.current_page ? data : null)
  } else if (Array.isArray(data?.data?.data)) {
    rows = data.data.data
    meta = data.data.meta || data.data
  }
  return { rows, meta: meta && meta.last_page ? meta : null }
}

async function loadForms(p = 1) {
  loading.value = true
  error.value = ''
  page.value = p
  try {
    const params = { page: p, per_page: filters.value.per_page }
    if (selectedGirl.value) params.girl_id = selectedGirl.value.id
    if (filters.value.status) params.status = filters.value.status
    if (filters.value.search) params.search = filters.value.search
    const { rows, meta } = parsePaged(await api.getConsentForms(params))
    forms.value = rows
    pagination.value = meta
  } catch (e) {
    error.value = e.message || 'Failed to load consent forms.'
    forms.value = []
  } finally {
    loading.value = false
  }
}

function resetFilters() {
  filters.value = { status: '', search: '', per_page: 25 }
  clearGirl()
}

let searchTimer = null
function onSearchInput() {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => loadForms(1), 400)
}

/* ---------- Girl search by name (filters by chosen girl) ---------- */
const girlQuery = ref('')
const girlResults = ref([])
const searchingGirls = ref(false)
const selectedGirl = ref(null)
let girlTimer = null

function onGirlInput() {
  clearTimeout(girlTimer)
  girlTimer = setTimeout(searchGirls, 350)
}

async function searchGirls() {
  const q = girlQuery.value.trim()
  if (!q) {
    girlResults.value = []
    return
  }
  searchingGirls.value = true
  try {
    const { rows } = parsePaged(await api.getGirls({ search: q, per_page: 20 }))
    girlResults.value = rows
  } catch {
    girlResults.value = []
  } finally {
    searchingGirls.value = false
  }
}

function pickGirl(g) {
  selectedGirl.value = g
  girlQuery.value = girlLabel(g)
  girlResults.value = []
  loadForms(1)
}

function clearGirl() {
  selectedGirl.value = null
  girlQuery.value = ''
  girlResults.value = []
  loadForms(1)
}

function girlLabel(g) {
  return [g.first_name, g.last_name].filter(Boolean).join(' ') || `#${g.id}`
}

/* ---------- Girl picker for the upload/edit modal (by name) ---------- */
const modalGirlQuery = ref('')
const modalGirlResults = ref([])
const modalSearching = ref(false)
const modalGirl = ref(null) // selected girl object for form.girl_id
let modalGirlTimer = null

function onModalGirlInput() {
  clearTimeout(modalGirlTimer)
  modalGirlTimer = setTimeout(searchModalGirls, 350)
}

async function searchModalGirls() {
  const q = modalGirlQuery.value.trim()
  if (!q) {
    modalGirlResults.value = []
    return
  }
  modalSearching.value = true
  try {
    const { rows } = parsePaged(await api.getGirls({ search: q, per_page: 20 }))
    modalGirlResults.value = rows
  } catch {
    modalGirlResults.value = []
  } finally {
    modalSearching.value = false
  }
}

function pickModalGirl(g) {
  modalGirl.value = g
  form.girl_id = g.id
  modalGirlQuery.value = girlLabel(g)
  modalGirlResults.value = []
}

function clearModalGirl() {
  modalGirl.value = null
  form.girl_id = ''
  modalGirlQuery.value = ''
  modalGirlResults.value = []
}

/* ---------- Create / Edit ---------- */
const showForm = ref(false)
const editing = ref(null)
const saving = ref(false)
const formError = ref('')
const fileInput = ref(null)

const form = reactive({ girl_id: '', status: 'unsigned', file: null })
const ACCEPT = '.pdf,.doc,.docx,.xls,.xlsx'
const MAX_SIZE = 10 * 1024 * 1024

function openCreate() {
  editing.value = null
  form.girl_id = ''
  form.status = 'unsigned'
  form.file = null
  clearModalGirl()
  if (fileInput.value) fileInput.value.value = ''
  formError.value = ''
  showForm.value = true
}

function openEdit(f) {
  editing.value = f
  form.girl_id = f.girl_id ?? ''
  form.status = f.status || 'unsigned'
  form.file = null
  // Show the girl's name from the record's compact girl object
  modalGirl.value = f.girl || (f.girl_id ? { id: f.girl_id } : null)
  modalGirlQuery.value = f.girl ? girlLabel(f.girl) : (f.girl_id ? `Girl #${f.girl_id}` : '')
  modalGirlResults.value = []
  if (fileInput.value) fileInput.value.value = ''
  formError.value = ''
  showForm.value = true
}

function onFileChange(e) {
  const f = e.target.files?.[0] || null
  if (f && f.size > MAX_SIZE) {
    formError.value = 'File exceeds the 10 MB limit.'
    e.target.value = ''
    form.file = null
    return
  }
  formError.value = ''
  form.file = f
}

function buildFormData() {
  const fd = new FormData()
  if (form.girl_id !== '' && form.girl_id != null) fd.append('girl_id', form.girl_id)
  fd.append('status', form.status)
  if (form.file) fd.append('file', form.file)
  return fd
}

async function saveForm() {
  formError.value = ''
  if (!editing.value && !form.file) {
    formError.value = 'Please choose a document to upload.'
    return
  }
  saving.value = true
  try {
    const fd = buildFormData()
    if (editing.value) {
      await api.updateConsentForm(editing.value.id, fd, 'patch')
      notify('Consent form updated.', 'success')
    } else {
      await api.createConsentForm(fd)
      notify('Consent form uploaded.', 'success')
    }
    showForm.value = false
    await loadForms(page.value)
  } catch (e) {
    formError.value = e.message || 'Save failed.'
    notify(e.message || 'Could not save the consent form.', 'error')
  } finally {
    saving.value = false
  }
}

async function removeForm(f) {
  if (!confirm(`Delete consent form "${f.original_name}"? The stored file will also be deleted.`)) return
  try {
    await api.deleteConsentForm(f.id)
    notify('Consent form deleted.', 'success')
    await loadForms(page.value)
  } catch (e) {
    notify(e.message || 'Could not delete the consent form.', 'error')
  }
}

/* ---------- Download / View (authenticated blob via signed URL) ----------
   The signed URL expires in 10 minutes and still requires the session;
   fetching it through axios sends the auth cookies and returns the bytes,
   which we then hand to the browser. ---------- */
async function fetchDocument(f) {
  if (!f.download_url) {
    notify('No download URL available — refresh the list and try again.', 'error')
    return null
  }
  try {
    const res = await api.downloadFile(f.download_url)
    return res.data
  } catch (e) {
    notify(e.status === 401 ? 'Not authenticated — please log in again.'
      : e.status === 403 ? 'Link expired or invalid — refresh the list and try again.'
      : (e.message || 'Could not fetch the document.'), 'error')
    return null
  }
}

async function download(f) {
  const blob = await fetchDocument(f)
  if (!blob) return
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = f.original_name || 'consent-form'
  document.body.appendChild(a)
  a.click()
  a.remove()
  URL.revokeObjectURL(url)
}

async function viewDocument(f) {
  const blob = await fetchDocument(f)
  if (!blob) return
  // Inline-viewable types open in a new tab; others fall back to download
  const inlineTypes = ['application/pdf', 'text/plain', 'text/html']
  const isImage = (f.mime_type || '').startsWith('image/')
  if (inlineTypes.includes(f.mime_type) || isImage) {
    window.open(URL.createObjectURL(blob), '_blank', 'noopener')
  } else {
    notify(`${f.original_name} opens outside the browser — downloading it instead.`, 'info')
    await download(f)
  }
}

/* ---------- Display helpers ---------- */
function girlName(f) {
  const g = f.girl
  if (!g) return `Girl #${f.girl_id}`
  return [g.first_name, g.last_name].filter(Boolean).join(' ') || `#${g.id}`
}
function uploaderName(f) {
  const u = f.uploader || f.uploaded_by_user
  if (!u) return f.uploaded_by ? `#${f.uploaded_by}` : '—'
  return u.name || `#${u.id}`
}
function formatSize(bytes) {
  if (bytes == null) return '—'
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}
function formatDate(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  return isNaN(d) ? iso : d.toLocaleString()
}

onMounted(loadForms)
</script>

<template>
  <div v-if="isAdmin">
    <div class="card card-feature p-4">
      <div class="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
        <h5 class="fw-bold mb-0">
          <i class="bi bi-file-earmark-lock-fill text-teal me-2"></i>Consent Forms
          <span v-if="pagination?.total != null" class="text-muted fw-normal fs-6">({{ pagination.total }} total)</span>
        </h5>
        <button class="btn btn-accent btn-sm px-3" @click="openCreate">
          <i class="bi bi-cloud-arrow-up me-1"></i>Upload Form
        </button>
      </div>

      <!-- Filters -->
      <div class="row g-3 mb-3">
        <div class="col-md-4 col-lg-3 position-relative">
          <label class="field"><span>Beneficiary (search by name)</span>
            <input v-model.trim="girlQuery" type="search" placeholder="e.g. Amina Wanjiru" autocomplete="off"
              @input="onGirlInput" />
          </label>
          <!-- Autocomplete dropdown -->
          <div v-if="girlQuery && (girlResults.length || searchingGirls)"
            class="position-absolute bg-white border rounded shadow-sm w-100" style="z-index: 1050; max-height: 240px; overflow-y: auto">
            <div v-if="searchingGirls" class="px-3 py-2 text-muted small">
              <span class="spinner-border spinner-border-sm me-2"></span>Searching…
            </div>
            <button v-for="g in girlResults" :key="g.id" type="button"
              class="d-flex w-100 align-items-center gap-2 px-3 py-2 border-0 bg-transparent text-start girl-option"
              @click="pickGirl(g)">
              <span class="fw-semibold">{{ girlLabel(g) }}</span>
              <span class="small text-muted ms-auto">{{ g.unique_code }}</span>
            </button>
            <div v-if="!searchingGirls && !girlResults.length" class="px-3 py-2 text-muted small">No beneficiaries found.</div>
          </div>
          <!-- Selected girl chip -->
          <div v-if="selectedGirl" class="mt-1">
            <span class="badge rounded-pill bg-success-subtle text-success-emphasis border border-success-subtle">
              {{ girlLabel(selectedGirl) }} ({{ selectedGirl.unique_code }})
              <i class="bi bi-x-lg ms-1" role="button" title="Clear" @click="clearGirl"></i>
            </span>
          </div>
        </div>
        <div class="col-md-3 col-lg-2">
          <label class="field"><span>Status</span>
            <select v-model="filters.status" @change="loadForms(1)">
              <option value="">All statuses</option>
              <option value="signed">Signed</option>
              <option value="unsigned">Unsigned</option>
            </select>
          </label>
        </div>
        <div class="col-md-4 col-lg-3">
          <label class="field"><span>Search file name</span>
            <input v-model.trim="filters.search" type="search" placeholder="e.g. consent.pdf" @input="onSearchInput" />
          </label>
        </div>
        <div class="col-md-2 col-lg-2">
          <label class="field"><span>Per page</span>
            <select v-model.number="filters.per_page" @change="loadForms(1)">
              <option :value="10">10</option>
              <option :value="25">25</option>
              <option :value="50">50</option>
              <option :value="100">100</option>
            </select>
          </label>
        </div>
        <div class="col-6 col-lg-2 d-flex align-items-end gap-2">
          <button class="btn btn-primary flex-grow-1" :disabled="loading" @click="loadForms(1)">
            <span v-if="loading" class="spinner-border spinner-border-sm me-1"></span>
            <template v-else>Go</template>
          </button>
          <button class="btn btn-outline-secondary" title="Reset" @click="resetFilters">
            <i class="bi bi-arrow-counterclockwise"></i>
          </button>
        </div>
      </div>

      <div v-if="error" class="alert alert-danger">{{ error }}</div>

      <div class="table-responsive">
        <table class="table locations-table align-middle mb-0">
          <thead>
            <tr>
              <th>File</th>
              <th>Beneficiary</th>
              <th>Status</th>
              <th>Size</th>
              <th>Uploaded By</th>
              <th>Uploaded At</th>
              <th class="text-end">Actions</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td colspan="7" class="text-center text-muted py-4">
                <span class="spinner-border spinner-border-sm me-2"></span>Loading consent forms…
              </td>
            </tr>
            <tr v-else-if="!forms.length">
              <td colspan="7" class="text-center text-muted py-4">No consent forms match the current filters.</td>
            </tr>
          </tbody>
          <tbody v-if="!loading">
            <tr v-for="f in forms" :key="f.id" class="location-row">
              <td>
                <div class="fw-semibold text-truncate" style="max-width: 220px" :title="f.original_name">
                  <i class="bi bi-file-earmark-text me-1 text-teal"></i>{{ f.original_name }}
                </div>
                <div class="small text-muted">{{ f.mime_type }}</div>
              </td>
              <td class="fw-semibold">{{ girlName(f) }}</td>
              <td>
                <span v-if="f.status === 'signed'"
                  class="badge rounded-pill bg-success-subtle text-success-emphasis border border-success-subtle">Signed</span>
                <span v-else
                  class="badge rounded-pill bg-warning-subtle text-warning-emphasis border border-warning-subtle">Unsigned</span>
              </td>
              <td>{{ formatSize(f.size) }}</td>
              <td>{{ uploaderName(f) }}</td>
              <td class="small text-muted">{{ formatDate(f.created_at) }}</td>
              <td class="text-end text-nowrap">
                <button class="btn btn-sm btn-outline-primary me-1" title="View document" @click="viewDocument(f)">
                  <i class="bi bi-eye"></i>
                </button>
                <button class="btn btn-sm btn-outline-primary me-1" title="Download (signed link)" @click="download(f)">
                  <i class="bi bi-download"></i>
                </button>
                <button class="btn btn-sm btn-outline-secondary me-1" title="Edit" @click="openEdit(f)">
                  <i class="bi bi-pencil"></i>
                </button>
                <button class="btn btn-sm btn-outline-danger" title="Delete" @click="removeForm(f)">
                  <i class="bi bi-trash"></i>
                </button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <!-- Pagination -->
      <div v-if="pagination && pagination.last_page > 1"
        class="d-flex flex-wrap justify-content-between align-items-center mt-3 gap-2">
        <span class="text-muted small">Page {{ pagination.current_page || page }} of {{ pagination.last_page }}</span>
        <div class="btn-group">
          <button class="btn btn-outline-secondary btn-sm" :disabled="(pagination.current_page || page) <= 1"
            @click="loadForms((pagination.current_page || page) - 1)">
            <i class="bi bi-chevron-left"></i> Prev
          </button>
          <button class="btn btn-outline-secondary btn-sm"
            :disabled="(pagination.current_page || page) >= pagination.last_page"
            @click="loadForms((pagination.current_page || page) + 1)">
            Next <i class="bi bi-chevron-right"></i>
          </button>
        </div>
      </div>
    </div>

    <!-- Upload / Edit modal -->
    <div v-if="showForm" class="loc-modal-backdrop" @click.self="showForm = false">
      <div class="loc-modal card card-feature p-4">
        <div class="d-flex justify-content-between align-items-start mb-3">
          <h5 class="fw-bold mb-0">
            <i class="bi bi-file-earmark-lock-fill text-teal me-2"></i>
            {{ editing ? 'Edit Consent Form' : 'Upload Consent Form' }}
          </h5>
          <button class="btn-close" @click="showForm = false"></button>
        </div>

        <div v-if="formError" class="alert alert-danger">{{ formError }}</div>

        <label class="field"><span>Beneficiary * (search by name)</span>
          <input v-model.trim="modalGirlQuery" type="search" placeholder="e.g. Amina Wanjiru" autocomplete="off"
            :disabled="!!editing" @input="onModalGirlInput" />
        </label>
        <!-- Autocomplete dropdown -->
        <div v-if="!editing && modalGirlQuery && (modalGirlResults.length || modalSearching)"
          class="position-relative" style="margin-top: -12px; margin-bottom: 12px">
          <div class="position-absolute bg-white border rounded shadow-sm w-100"
            style="z-index: 1050; max-height: 240px; overflow-y: auto">
            <div v-if="modalSearching" class="px-3 py-2 text-muted small">
              <span class="spinner-border spinner-border-sm me-2"></span>Searching…
            </div>
            <button v-for="g in modalGirlResults" :key="g.id" type="button"
              class="d-flex w-100 align-items-center gap-2 px-3 py-2 border-0 bg-transparent text-start girl-option"
              @click="pickModalGirl(g)">
              <span class="fw-semibold">{{ girlLabel(g) }}</span>
              <span class="small text-muted ms-auto">{{ g.unique_code }}</span>
            </button>
            <div v-if="!modalSearching && !modalGirlResults.length" class="px-3 py-2 text-muted small">No beneficiaries found.</div>
          </div>
        </div>
        <!-- Selected girl chip -->
        <div v-if="modalGirl" class="mb-3">
          <span class="badge rounded-pill bg-success-subtle text-success-emphasis border border-success-subtle">
            {{ modalGirlQuery || `Girl #${modalGirl.id}` }}{{ modalGirl.unique_code ? ` (${modalGirl.unique_code})` : '' }}
            <i v-if="!editing" class="bi bi-x-lg ms-1" role="button" title="Clear" @click="clearModalGirl"></i>
          </span>
        </div>
        <label class="field"><span>Status *</span>
          <select v-model="form.status">
            <option value="signed">Signed</option>
            <option value="unsigned">Unsigned</option>
          </select>
        </label>
        <label class="field"><span>Document (PDF, DOC, DOCX, XLS, XLSX — max 10 MB)
            {{ editing ? '— leave empty to keep the current file' : '*' }}</span>
          <input ref="fileInput" type="file" :accept="ACCEPT" @change="onFileChange" />
        </label>

        <div class="d-flex gap-2 mt-3">
          <button class="btn btn-primary flex-grow-1" :disabled="saving" @click="saveForm">
            <span v-if="saving" class="spinner-border spinner-border-sm me-1"></span>
            {{ editing ? 'Save Changes' : 'Upload Form' }}
          </button>
          <button class="btn btn-outline-secondary" @click="showForm = false">Cancel</button>
        </div>
      </div>
    </div>
  </div>

  <!-- Non-admin fallback -->
  <div v-else class="card card-feature p-5 text-center">
    <div class="icon-badge mx-auto mb-3"><i class="bi bi-shield-lock-fill"></i></div>
    <h5 class="fw-bold">Restricted</h5>
    <p class="text-muted mb-0">Consent forms are only available to Admin and Superadmin users.</p>
  </div>
</template>

<style scoped>
.girl-option:hover {
  background: #f8f9fa;
}
.girl-option + .girl-option {
  border-top: 1px solid #eee;
}
</style>
