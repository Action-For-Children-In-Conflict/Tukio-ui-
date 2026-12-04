<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useAuthStore } from '../stores/auth'
import { api } from '../services/api'
import { notify } from '../services/toast'

const auth = useAuthStore()
const role = computed(() => auth.user?.role || '')
const isManager = computed(() => ['Moderator', 'Admin', 'superadmin', 'admin', 'comunity-champion'].includes(role.value))
const canViewAll = computed(() => ['Moderator', 'Admin', 'superadmin', 'admin', 'omdc', 'subcountydcs'].includes(role.value))
const isAdmin = computed(() => ['Admin', 'superadmin', 'admin'].includes(role.value))

/* ---------- State ---------- */
const filters = ref({ location_id: '', school_id: '', search: '', per_page: 25 })
const girls = ref([])
const pagination = ref(null)
const loading = ref(false)
const error = ref('')
const page = ref(1)

const locations = ref([]) // for location filter + form dropdown
const schools = ref([]) // for school filter + form dropdown
const showForm = ref(false)
const editing = ref(null)
const saving = ref(false)
const formError = ref('')

const form = reactive({
  unique_code: '',
  first_name: '',
  last_name: '',
  location_id: '',
  school_id: '',
  parent_name: '',
  parent_phonenumber: '',
})

/* ---------- Normalise paginated payloads ---------- */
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
  } else if (Array.isArray(data?.girls)) {
    rows = data.girls
    meta = data.meta || null
  }
  return { rows, meta: meta && meta.last_page ? meta : null }
}

async function loadGirls(p = 1) {
  loading.value = true
  error.value = ''
  page.value = p
  try {
    const params = { page: p, per_page: filters.value.per_page }
    if (filters.value.location_id) params.location_id = filters.value.location_id
    if (filters.value.school_id) params.school_id = filters.value.school_id
    if (filters.value.search) params.search = filters.value.search
    const { rows, meta } = parsePaged(await api.getGirls(params))
    girls.value = rows
    pagination.value = meta
  } catch (e) {
    error.value = e.message || 'Failed to load beneficiaries.'
    girls.value = []
  } finally {
    loading.value = false
  }
}

async function loadLookups() {
  // Location register (single fetch, API allows up to 100 per page)
  try {
    const data = await api.getLocations({ page: 1, per_page: 100 })
    const meta = data?.meta || data?.pagination || (data?.current_page ? data : null)
    const rows = Array.isArray(data) ? data
      : Array.isArray(data?.data) ? data.data
        : Array.isArray(data?.data?.data) ? data.data.data
          : []
    locations.value = rows.filter((r) => r && typeof r === 'object')
    // Fetch remaining pages if any
    if (meta?.last_page && meta.last_page > 1) {
      for (let p = 2; p <= meta.last_page; p++) {
        const next = await api.getLocations({ page: p, per_page: 100 })
        const more = Array.isArray(next?.data) ? next.data : []
        locations.value.push(...more.filter((r) => r && typeof r === 'object'))
      }
    }
  } catch {
    locations.value = []
  }
  // Schools register
  try {
    const list = []
    let p = 1
    for (; ;) {
      const data = await api.getSchools({ page: p, per_page: 100 })
      const meta = data?.meta || data?.pagination || (data?.current_page ? data : null)
      const rows = Array.isArray(data) ? data
        : Array.isArray(data?.data) ? data.data
          : Array.isArray(data?.data?.data) ? data.data.data
            : []
      list.push(...rows.filter((r) => r && typeof r === 'object'))
      if (meta?.last_page && p < meta.last_page) { p++; continue }
      break
    }
    schools.value = list
  } catch {
    schools.value = []
  }
}

function resetFilters() {
  filters.value = { location_id: '', school_id: '', search: '', per_page: 25 }
  loadGirls(1)
}

let searchTimer = null
watch(() => filters.value.search, () => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => loadGirls(1), 400)
})

onMounted(() => {
  loadGirls(1)
  loadLookups()
  loadChampions()
})

// Reload champions if the user logs in/out or their role changes
watch(isAdmin, () => loadChampions())

/* ---------- Create / Edit ---------- */
function openCreate() {
  editing.value = null
  Object.assign(form, {
    unique_code: '',
    first_name: '',
    last_name: '',
    location_id: '',
    school_id: '',
    parent_name: '',
    parent_phonenumber: '',
  })
  formError.value = ''
  showForm.value = true
}

function openEdit(girl) {
  editing.value = girl
  Object.assign(form, {
    unique_code: girl.unique_code || '',
    first_name: girl.first_name || '',
    last_name: girl.last_name || '',
    location_id: girl.location_id || '',
    school_id: girl.school_id || '',
    parent_name: girl.parent_name || '',
    parent_phonenumber: girl.parent_phonenumber || '',
  })
  formError.value = ''
  showForm.value = true
}

async function saveForm() {
  saving.value = true
  formError.value = ''
  try {
    const payload = {
      unique_code: form.unique_code,
      first_name: form.first_name,
      last_name: form.last_name,
      parent_name: form.parent_name,
      parent_phonenumber: form.parent_phonenumber,
    }
    payload.location_id = form.location_id ? Number(form.location_id) : null
    payload.school_id = form.school_id ? Number(form.school_id) : null
    if (editing.value) {
      await api.updateGirl(editing.value.id, payload)
      notify(`${form.first_name} ${form.last_name} updated successfully.`, 'success')
    } else {
      await api.createGirl(payload)
      notify(`${form.first_name} ${form.last_name} (${form.unique_code}) added as a beneficiary.`, 'success')
    }
    showForm.value = false
    await loadGirls(page.value)
  } catch (e) {
    formError.value = e.message || 'Save failed.'
    notify(e.message || 'Could not save the beneficiary.', 'error')
  } finally {
    saving.value = false
  }
}

async function removeGirl(girl) {
  if (!confirm(`Delete "${girl.first_name} ${girl.last_name}" (${girl.unique_code})? This cannot be undone.`)) return
  try {
    await api.deleteGirl(girl.id)
    notify(`${girl.first_name} ${girl.last_name} (${girl.unique_code}) deleted.`, 'success')
    await loadGirls(page.value)
  } catch (e) {
    error.value = e.message || 'Delete failed.'
    notify(e.message || 'Could not delete the beneficiary.', 'error')
  }
}

/* ---------- Detail ---------- */
const detailGirl = ref(null)
const loadingDetail = ref(false)

async function openDetail(girl) {
  loadingDetail.value = true
  detailGirl.value = girl // show row data immediately
  try {
    const data = await api.getGirl(girl.id)
    detailGirl.value = data?.data?.girl || data?.data || data || girl
  } catch {
    // keep row data on fetch failure
  } finally {
    loadingDetail.value = false
  }
}

/* ---------- Display helpers ---------- */
function fullName(g) {
  return [g.first_name, g.last_name].filter(Boolean).join(' ') || `#${g.id}`
}
function locationName(g) {
  const loc = g.location
  if (!loc) return '—'
  return loc.location || loc.name || `#${loc.id}`
}
function schoolName(g) {
  const s = g.school
  if (!s) return '—'
  return s.name || `#${s.id}`
}
function creatorName(g) {
  const u = g.creator || g.created_by_user || g.user
  if (!u) return '—'
  return u.name || `#${u.id}`
}

/* ---------- Champion assignment (Admin/superadmin) ---------- */
const champions = ref([])
const assigningId = ref(null)

async function loadChampions() {
  if (!isAdmin.value) return
  try {
    const data = await api.getChampions()
    champions.value = (data?.champions || []).filter((c) => c && typeof c === 'object')
  } catch {
    champions.value = []
  }
}

async function onAssignChampion(girl, event) {
  const championId = event.target.value === '' ? null : Number(event.target.value)
  assigningId.value = girl.id
  try {
    const updated = await api.assignChampion(girl.id, championId)
    const record = updated?.data || updated || {}
    // Merge refreshed record (with nested champion) into the list
    const idx = girls.value.findIndex((g) => g.id === girl.id)
    if (idx !== -1) girls.value[idx] = { ...girls.value[idx], ...record }
    if (detailGirl.value && detailGirl.value.id === girl.id) detailGirl.value = { ...detailGirl.value, ...record }
    if (championId === null) {
      notify(`${fullName(girl)} unassigned from champion.`, 'info')
    } else {
      const champ = champions.value.find((c) => c.id === championId)
      notify(`${fullName(girl)} assigned to ${champ?.name || 'champion'}.`, 'success')
    }
  } catch (e) {
    notify(e.message || 'Could not assign champion.', 'error')
    // Restore the select to its previous value
    event.target.value = girl.champion_id ?? ''
  } finally {
    assigningId.value = null
  }
}

function championName(g) {
  return g.champion?.name || '—'
}
function assignedByName(g) {
  const u = g.assigner
  if (u) return u.name || `#${u.id}`
  return g.assigned_by ? `#${g.assigned_by}` : '—'
}
function formatDate(iso) {
  if (!iso) return '—'
  const d = new Date(iso)
  return isNaN(d) ? iso : d.toLocaleString()
}
</script>

<template>
  <div>
    <div class="card card-feature p-4">
      <div class="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
        <h5 class="fw-bold mb-0">
          <i class="bi bi-people-fill text-teal me-2"></i>Girls (Beneficiaries)
          <span v-if="pagination?.total != null" class="text-muted fw-normal fs-6">({{ pagination.total }} total)</span>
        </h5>
        <button v-if="isManager" class="btn btn-accent btn-sm px-3" @click="openCreate">
          <i class="bi bi-plus-lg me-1"></i>Add Beneficiary
        </button>
      </div>

      <!-- Filters -->
      <div class="row g-3 mb-3">
        <div class="col-md-4 col-lg-3">
          <label class="field"><span>Search</span>
            <input v-model.trim="filters.search" type="search" placeholder="Code or name…" />
          </label>
        </div>
        <div class="col-md-4 col-lg-3">
          <label class="field"><span>Location</span>
            <select v-model="filters.location_id">
              <option value="">All locations</option>
              <option v-for="l in locations" :key="l.id" :value="l.id">{{ l.location || l.name }}</option>
            </select>
          </label>
        </div>
        <div class="col-md-4 col-lg-3">
          <label class="field"><span>School</span>
            <select v-model="filters.school_id">
              <option value="">All schools</option>
              <option v-for="s in schools" :key="s.id" :value="s.id">{{ s.name }}</option>
            </select>
          </label>
        </div>
        <div class="col-md-6 col-lg-2 d-flex align-items-end gap-2">
          <button class="btn btn-primary flex-grow-1" :disabled="loading" @click="loadGirls(1)">
            <span v-if="loading" class="spinner-border spinner-border-sm"></span>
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
              <th>Code</th>
              <th>Name</th>
              <th>Location</th>
              <th>School</th>
              <th>Parent / Guardian</th>
              <th>Champion</th>
              <th v-if="isAdmin">Assign Champion</th>
              <th>Status</th>
              <th v-if="canViewAll">Added By</th>
              <th v-if="isAdmin">Assigned By</th>
              <th v-if="isAdmin">Assigned At</th>
              <th class="text-end">Actions</th>
              <th v-if="isManager"></th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td :colspan="isAdmin ? 12 : canViewAll ? 10 : 9" class="text-center text-muted py-4">
                <span class="spinner-border spinner-border-sm me-2"></span>Loading beneficiaries…
              </td>
            </tr>
            <tr v-else-if="!girls.length">
              <td :colspan="isAdmin ? 12 : canViewAll ? 10 : 9" class="text-center text-muted py-4">No beneficiaries match the current
                filters.</td>
            </tr>
          </tbody>
          <tbody v-if="!loading">
            <tr v-for="g in girls" :key="g.id" class="location-row">
              <td><span class="badge rounded-pill bg-light text-dark border">{{ g.unique_code }}</span></td>
              <td class="fw-semibold">{{ fullName(g) }}</td>
              <td>{{ locationName(g) }}</td>
              <td>{{ schoolName(g) }}</td>
              <td>
                <div class="small fw-semibold">{{ g.parent_name || '—' }}</div>
                <div class="small text-muted" v-if="g.parent_phonenumber">{{ g.parent_phonenumber }}</div>
              </td>
              <td>
                <!-- Assigned champion name (read-only, shown to everyone) -->
                <span v-if="g.champion" class="fw-semibold">{{ championName(g) }}</span>
                <span v-else class="text-muted">—</span>
              </td>
              <td v-if="isAdmin">
                <!-- Assign Champion dropdown (Admin/superadmin only) -->
                <select class="form-select form-select-sm champ-select"
                  :value="g.champion_id ?? ''" :disabled="assigningId === g.id"
                  title="Assign champion"
                  @change="onAssignChampion(g, $event)">
                  <option value="">Assign champion…</option>
                  <option v-for="c in champions" :key="c.id" :value="c.id">{{ c.name }}</option>
                </select>
              </td>
              <td>
                <span v-if="g.is_active" class="badge rounded-pill bg-success-subtle text-success-emphasis border border-success-subtle">Active</span>
                <span v-else class="badge rounded-pill bg-secondary-subtle text-secondary-emphasis border border-secondary-subtle">Inactive</span>
              </td>
              <td v-if="canViewAll">{{ creatorName(g) }}</td>
              <td v-if="isAdmin" class="small text-muted">{{ assignedByName(g) }}</td>
              <td v-if="isAdmin" class="small text-muted">{{ formatDate(g.assigned_at) }}</td>
              <td class="text-end text-nowrap">
                <button class="btn btn-sm btn-outline-primary" title="View details" @click="openDetail(g)">
                  <i class="bi bi-eye me-1"></i>View
                </button>
              </td>
              <td v-if="isManager" class="text-end text-nowrap">
                <button class="btn btn-sm btn-outline-secondary me-1" title="Edit" @click="openEdit(g)">
                  <i class="bi bi-pencil"></i>
                </button>
                <button class="btn btn-sm btn-outline-danger" title="Delete" @click="removeGirl(g)">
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
            @click="loadGirls((pagination.current_page || page) - 1)">
            <i class="bi bi-chevron-left"></i> Prev
          </button>
          <button class="btn btn-outline-secondary btn-sm"
            :disabled="(pagination.current_page || page) >= pagination.last_page"
            @click="loadGirls((pagination.current_page || page) + 1)">
            Next <i class="bi bi-chevron-right"></i>
          </button>
        </div>
      </div>
    </div>

    <!-- Create / Edit modal -->
    <div v-if="showForm" class="loc-modal-backdrop" @click.self="showForm = false">
      <div class="loc-modal card card-feature p-4">
        <div class="d-flex justify-content-between align-items-start mb-3">
          <h5 class="fw-bold mb-0">
            <i class="bi bi-person-plus-fill text-teal me-2"></i>{{ editing ? 'Edit Beneficiary' : 'Add Beneficiary' }}
          </h5>
          <button class="btn-close" @click="showForm = false"></button>
        </div>

        <div v-if="formError" class="alert alert-danger">{{ formError }}</div>

        <label class="field"><span>Unique Code *</span>
          <input v-model.trim="form.unique_code" placeholder="e.g. GRL-1001" />
        </label>
        <div class="row g-2">
          <div class="col-6">
            <label class="field"><span>First Name *</span>
              <input v-model.trim="form.first_name" placeholder="e.g. Amina" />
            </label>
          </div>
          <div class="col-6">
            <label class="field"><span>Last Name *</span>
              <input v-model.trim="form.last_name" placeholder="e.g. Wanjiru" />
            </label>
          </div>
        </div>
        <div class="row g-2">
          <div class="col-6">
            <label class="field"><span>Location</span>
              <select v-model="form.location_id">
                <option value="">— None —</option>
                <option v-for="l in locations" :key="l.id" :value="l.id">{{ l.location || l.name }}</option>
              </select>
            </label>
          </div>
          <div class="col-6">
            <label class="field"><span>School</span>
              <select v-model="form.school_id">
                <option value="">— None —</option>
                <option v-for="s in schools" :key="s.id" :value="s.id">{{ s.name }}</option>
              </select>
            </label>
          </div>
        </div>
        <label class="field"><span>Parent / Guardian Name *</span>
          <input v-model.trim="form.parent_name" placeholder="e.g. Mary Wanjiru" />
        </label>
        <label class="field"><span>Parent / Guardian Phone *</span>
          <input v-model.trim="form.parent_phonenumber" placeholder="e.g. 0712345678" />
        </label>

        <div class="d-flex gap-2 mt-3">
          <button class="btn btn-primary flex-grow-1" :disabled="saving" @click="saveForm">
            <span v-if="saving" class="spinner-border spinner-border-sm me-1"></span>
            {{ editing ? 'Save Changes' : 'Create Beneficiary' }}
          </button>
          <button class="btn btn-outline-secondary" @click="showForm = false">Cancel</button>
        </div>
      </div>
    </div>

    <!-- Detail modal -->
    <div v-if="detailGirl" class="loc-modal-backdrop" @click.self="detailGirl = null">
      <div class="loc-modal card card-feature p-4">
        <div class="d-flex justify-content-between align-items-start mb-3">
          <h5 class="fw-bold mb-0">
            <i class="bi bi-person-fill text-teal me-2"></i>{{ fullName(detailGirl) }}
          </h5>
          <button class="btn-close" @click="detailGirl = null"></button>
        </div>

        <div v-if="loadingDetail" class="text-center text-muted py-2">
          <span class="spinner-border spinner-border-sm me-2"></span>Refreshing details…
        </div>

        <dl class="row mb-0 loc-detail">
          <dt class="col-5">Unique Code</dt>
          <dd class="col-7"><span class="badge rounded-pill bg-light text-dark border">{{ detailGirl.unique_code
              }}</span>
          </dd>
          <dt class="col-5">First Name</dt>
          <dd class="col-7">{{ detailGirl.first_name || '—' }}</dd>
          <dt class="col-5">Last Name</dt>
          <dd class="col-7">{{ detailGirl.last_name || '—' }}</dd>
          <dt class="col-5">Location</dt>
          <dd class="col-7">{{ locationName(detailGirl) }}</dd>
          <dt class="col-5">School</dt>
          <dd class="col-7">{{ schoolName(detailGirl) }}</dd>
          <dt class="col-5">Parent / Guardian</dt>
          <dd class="col-7">{{ detailGirl.parent_name || '—' }}</dd>
          <dt class="col-5">Parent Phone</dt>
          <dd class="col-7">{{ detailGirl.parent_phonenumber || '—' }}</dd>
          <dt class="col-5">Added By</dt>
          <dd class="col-7">{{ creatorName(detailGirl) }}</dd>
          <dt class="col-5">Assigned Champion</dt>
          <dd class="col-7">
            <span v-if="detailGirl.champion" class="fw-semibold">{{ championName(detailGirl) }}</span>
            <span v-else class="text-muted">— Unassigned —</span>
          </dd>
          <template v-if="isAdmin">
            <dt class="col-5">Assign Champion</dt>
            <dd class="col-7">
              <select class="form-select form-select-sm champ-select"
                :value="detailGirl.champion_id ?? ''" :disabled="assigningId === detailGirl.id"
                @change="onAssignChampion(detailGirl, $event)">
                <option value="">Assign champion…</option>
                <option v-for="c in champions" :key="c.id" :value="c.id">{{ c.name }}</option>
              </select>
            </dd>
          </template>
          <dt class="col-5">Assignment Status</dt>
          <dd class="col-7">
            <span v-if="detailGirl.is_active" class="badge rounded-pill bg-success-subtle text-success-emphasis border border-success-subtle">Active</span>
            <span v-else class="badge rounded-pill bg-secondary-subtle text-secondary-emphasis border border-secondary-subtle">Inactive</span>
          </dd>
          <dt class="col-5">Assigned By</dt>
          <dd class="col-7">{{ assignedByName(detailGirl) }}</dd>
          <dt class="col-5">Assigned At</dt>
          <dd class="col-7">{{ formatDate(detailGirl.assigned_at) }}</dd>
          <dt class="col-5">ID</dt>
          <dd class="col-7">{{ detailGirl.id }}</dd>
        </dl>

        <div v-if="isManager" class="d-flex gap-2 mt-3">
          <button class="btn btn-primary flex-grow-1" @click="openEdit(detailGirl); detailGirl = null">
            <i class="bi bi-pencil me-1"></i>Edit
          </button>
          <button class="btn btn-outline-danger" @click="removeGirl(detailGirl); detailGirl = null">
            <i class="bi bi-trash me-1"></i>Delete
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
