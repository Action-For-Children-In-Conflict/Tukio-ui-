<script setup>
import { computed, onMounted, reactive, ref, watch } from 'vue'
import { useAuthStore } from '../stores/auth'
import { api } from '../services/api'
import { notify } from '../services/toast'

const auth = useAuthStore()
const isAdmin = computed(() => ['Admin', 'superadmin', 'admin'].includes(auth.user?.role || ''))

/* ---------- State ---------- */
const filters = ref({ county: '', sub_county: '', location_id: '', is_partner: '', search: '', per_page: 25 })
const schools = ref([])
const pagination = ref(null)
const loading = ref(false)
const error = ref('')
const page = ref(1)

const locations = ref([]) // for location filter (respects current filters)
const allLocations = ref([]) // location register (objects with id, county, sub_county, location)
const locationOptions = ref({ counties: [], sub_counties: [] }) // from /locations/options
const showForm = ref(false)
const editing = ref(null) // school being edited
const saving = ref(false)
const formError = ref('')

const form = reactive({
  name: '',
  county: '',
  sub_county: '',
  location_id: '',
  is_partner: false,
})

/* ---------- Normalise paginated payloads (same shapes as locations) ---------- */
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
  } else if (Array.isArray(data?.schools)) {
    rows = data.schools
    meta = data.meta || null
  }
  return { rows, meta: meta && meta.last_page ? meta : null }
}

async function loadSchools(p = 1) {
  loading.value = true
  error.value = ''
  page.value = p
  try {
    const params = { page: p, per_page: filters.value.per_page }
    if (filters.value.county) params.county = filters.value.county
    if (filters.value.sub_county) params.sub_county = filters.value.sub_county
    if (filters.value.location_id) params.location_id = filters.value.location_id
    if (filters.value.is_partner !== '') params.is_partner = filters.value.is_partner
    if (filters.value.search) params.search = filters.value.search
    const { rows, meta } = parsePaged(await api.getSchools(params))
    schools.value = rows
    pagination.value = meta
  } catch (e) {
    error.value = e.message || 'Failed to load schools.'
    schools.value = []
  } finally {
    loading.value = false
  }
}

async function loadAllLocations() {
  // Location register (objects with id, county, sub_county, location) — used for
  // cascading sub-counties and the Linked Location dropdown.
  try {
    const rows = []
    let p = 1
    for (;;) {
      const data = await api.getLocations({ page: p, per_page: 100 })
      let meta = data?.meta || data?.pagination || (data?.current_page ? data : null)
      let pageRows = Array.isArray(data) ? data
        : Array.isArray(data?.data) ? data.data
        : Array.isArray(data?.data?.data) ? data.data.data
        : []
      if (Array.isArray(pageRows) && pageRows.length && typeof pageRows[0] !== 'object') {
        pageRows = []
        meta = null
      }
      rows.push(...pageRows)
      if (meta && meta.last_page && p < meta.last_page) { p++; continue }
      break
    }
    allLocations.value = rows.filter((r) => r && typeof r === 'object')
  } catch {
    allLocations.value = []
  }
  // Simple option lists for the county dropdown.
  try {
    const data = await api.getLocationOptions({})
    const d = data?.data || data || {}
    locationOptions.value = { counties: d.counties || [], sub_counties: d.sub_counties || [] }
  } catch {
    locationOptions.value = { counties: [], sub_counties: [] }
  }
}

async function loadLocations() {
  try {
    const params = {}
    if (filters.value.county) params.county = filters.value.county
    if (filters.value.sub_county) params.sub_county = filters.value.sub_county
    const data = await api.getLocationOptions(params)
    // Flatten all locations into [{id, location, county, sub_county}]
    const locs = []
    for (const item of data.locations || []) {
      if (typeof item === 'object') locs.push(item)
    }
    locations.value = locs
  } catch {
    locations.value = []
  }
}

function resetFilters() {
  filters.value = { county: '', sub_county: '', location_id: '', is_partner: '', search: '', per_page: 25 }
  loadSchools(1)
}

let searchTimer = null
watch(() => filters.value.search, () => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => loadSchools(1), 400)
})
watch(() => filters.value.county, (c) => {
  filters.value.sub_county = ''
  loadLocations()
})
watch(() => filters.value.sub_county, () => loadLocations())

onMounted(() => {
  loadSchools(1)
  loadLocations()
  loadAllLocations()
})

/* ---------- Create / Edit ---------- */
function openCreate() {
  editing.value = null
  Object.assign(form, { name: '', county: filters.value.county || '', sub_county: filters.value.sub_county || '', location_id: '', is_partner: false })
  formError.value = ''
  showForm.value = true
}

function openEdit(school) {
  editing.value = school
  Object.assign(form, {
    name: school.name || '',
    county: school.county || '',
    sub_county: school.sub_county || '',
    location_id: school.location_id || '',
    is_partner: !!school.is_partner,
  })
  formError.value = ''
  showForm.value = true
}

async function saveForm() {
  saving.value = true
  formError.value = ''
  try {
    const payload = {
      name: form.name,
      county: form.county,
      sub_county: form.sub_county,
    }
    if (form.location_id) payload.location_id = Number(form.location_id)
    payload.is_partner = !!form.is_partner
    if (editing.value) {
      await api.updateSchool(editing.value.id, payload)
      notify(`${form.name} updated successfully.`, 'success')
    } else {
      await api.createSchool(payload)
      notify(`${form.name} added to the schools register.`, 'success')
    }
    showForm.value = false
    await loadSchools(page.value)
  } catch (e) {
    formError.value = e.message || 'Save failed.'
    notify(e.message || 'Could not save the school.', 'error')
  } finally {
    saving.value = false
  }
}

async function removeSchool(school) {
  if (!confirm(`Delete "${school.name}"? This cannot be undone.`)) return
  try {
    await api.deleteSchool(school.id)
    notify(`${school.name} deleted from the register.`, 'success')
    await loadSchools(page.value)
  } catch (e) {
    error.value = e.message || 'Delete failed.'
    notify(e.message || 'Could not delete the school.', 'error')
  }
}

/* ---------- Toggle partner flag inline ---------- */
const togglingId = ref(null)

async function togglePartner(school) {
  togglingId.value = school.id
  error.value = ''
  try {
    // Only send the field being changed so nothing else is overwritten
    const updated = await api.updateSchool(school.id, { is_partner: !school.is_partner })
    notify(`${school.name} is ${!school.is_partner ? 'now marked as a partner school' : 'no longer a partner school'}.`, 'success')
    // Merge the updated record (or fall back to local flip) into the list
    const idx = schools.value.findIndex((s) => s.id === school.id)
    if (idx !== -1) schools.value[idx] = { ...schools.value[idx], ...(updated?.data?.school || updated?.data || updated), is_partner: !school.is_partner }
  } catch (e) {
    error.value = e.message || 'Could not update partner status.'
    notify(e.message || 'Could not update partner status.', 'error')
  } finally {
    togglingId.value = null
  }
}

/* ---------- Form dropdown options derived from locations ---------- */
const formCounties = computed(() => {
  if (locationOptions.value.counties.length) return locationOptions.value.counties
  const set = new Set()
  for (const l of allLocations.value) {
    if (l.county) set.add(l.county)
  }
  return [...set].sort()
})

const formSubCounties = computed(() => {
  if (locationOptions.value.counties.length) {
    return allLocations.value
      .filter((l) => !form.county || l.county === form.county)
      .map((l) => l.sub_county)
      .filter(Boolean)
      .filter((v, i, a) => a.indexOf(v) === i)
      .sort()
  }
  const set = new Set()
  for (const l of allLocations.value) {
    if (form.county && (l.county || '') !== form.county) continue
    if (l.sub_county) set.add(l.sub_county)
  }
  return [...set].sort()
})

const formLocations = computed(() => {
  return allLocations.value.filter((l) => {
    if (form.county && (l.county || '') !== form.county) return false
    if (form.sub_county && (l.sub_county || '') !== form.sub_county) return false
    return true
  })
})

function onFormCountyChange() {
  form.sub_county = ''
  form.location_id = ''
}

function onFormSubCountyChange() {
  form.location_id = ''
}

function linkedLocationName(school) {
  const loc = school.location
  if (!loc) return '—'
  return loc.location || loc.name || `#${loc.id}`
}

/* ---------- School detail ---------- */
const detailSchool = ref(null)
const loadingDetail = ref(false)

async function openDetail(school) {
  loadingDetail.value = true
  detailSchool.value = school // show row data immediately
  try {
    const data = await api.getSchool(school.id)
    detailSchool.value = data?.data?.school || data?.data || data || school
  } catch {
    // keep row data on fetch failure
  } finally {
    loadingDetail.value = false
  }
}
</script>

<template>
  <div>
    <!-- Single card: heading + filters + table + pagination -->
    <div class="card card-feature p-4">
      <div class="d-flex flex-wrap justify-content-between align-items-center mb-3 gap-2">
        <h5 class="fw-bold mb-0">
          <i class="bi bi-buildings-fill text-teal me-2"></i>Schools
          <span v-if="pagination?.total != null" class="text-muted fw-normal fs-6">({{ pagination.total }} total)</span>
        </h5>
        <button v-if="isAdmin" class="btn btn-accent btn-sm px-3" @click="openCreate">
          <i class="bi bi-plus-lg me-1"></i>Add School
        </button>
      </div>

      <!-- Filters -->
      <div class="row g-3 mb-3">
        <div class="col-md-4 col-lg-3">
          <label class="field"><span>Search</span>
            <input v-model.trim="filters.search" type="search" placeholder="School name…" />
          </label>
        </div>
        <div class="col-md-4 col-lg-2">
          <label class="field"><span>County</span>
            <input v-model.trim="filters.county" placeholder="e.g. Laikipia" />
          </label>
        </div>
        <div class="col-md-4 col-lg-2">
          <label class="field"><span>Sub-County</span>
            <input v-model.trim="filters.sub_county" placeholder="e.g. Laikipia North" />
          </label>
        </div>
        <div class="col-md-4 col-lg-2">
          <label class="field"><span>Location</span>
            <select v-model="filters.location_id">
              <option value="">All locations</option>
              <option v-for="l in locations" :key="l.id" :value="l.id">{{ l.location || l.name }}</option>
            </select>
          </label>
        </div>
        <div class="col-md-4 col-lg-2">
          <label class="field"><span>Partner</span>
            <select v-model="filters.is_partner">
              <option value="">All schools</option>
              <option value="1">Partner schools only</option>
              <option value="0">Non-partner only</option>
            </select>
          </label>
        </div>
        <div class="col-md-4 col-lg-1 d-flex align-items-end gap-2">
          <button class="btn btn-primary flex-grow-1" :disabled="loading" @click="loadSchools(1)">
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
              <th>Name</th>
              <th>County</th>
              <th>Sub-County</th>
              <th>Linked Location</th>
              <th>Partner</th>
              <th class="text-end">Actions</th>
              <th v-if="isAdmin"></th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="loading">
              <td :colspan="isAdmin ? 7 : 6" class="text-center text-muted py-4">
                <span class="spinner-border spinner-border-sm me-2"></span>Loading schools…
              </td>
            </tr>
            <tr v-else-if="!schools.length">
              <td :colspan="isAdmin ? 7 : 6" class="text-center text-muted py-4">No schools match the current filters.
              </td>
            </tr>
          </tbody>
          <tbody v-if="!loading">
            <tr v-for="s in schools" :key="s.id" class="location-row">
              <td class="fw-semibold">{{ s.name }}</td>
              <td>{{ s.county }}</td>
              <td>{{ s.sub_county }}</td>
              <td>{{ linkedLocationName(s) }}</td>
              <td>
                <span v-if="s.is_partner" class="badge rounded-pill partner-badge">
                  <i class="bi bi-star-fill me-1"></i>Partner
                </span>
                <span v-else class="text-muted small">—</span>
              </td>
              <td class="text-end text-nowrap">
                <button class="btn btn-sm btn-outline-primary" title="View details" @click="openDetail(s)">
                  <i class="bi bi-eye me-1"></i>View
                </button>
              </td>
              <td v-if="isAdmin" class="text-end text-nowrap">
                <button
                  class="btn btn-sm me-1"
                  :class="s.is_partner ? 'btn-outline-warning' : 'btn-outline-success'"
                  :title="s.is_partner ? 'Remove partner flag' : 'Mark as partner school'"
                  :disabled="togglingId === s.id"
                  @click="togglePartner(s)"
                >
                  <span v-if="togglingId === s.id" class="spinner-border spinner-border-sm"></span>
                  <i v-else class="bi" :class="s.is_partner ? 'bi-star-fill' : 'bi-star'"></i>
                </button>
                <button class="btn btn-sm btn-outline-secondary me-1" title="Edit" @click="openEdit(s)">
                  <i class="bi bi-pencil"></i>
                </button>
                <button class="btn btn-sm btn-outline-danger" title="Delete" @click="removeSchool(s)">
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
            @click="loadSchools((pagination.current_page || page) - 1)">
            <i class="bi bi-chevron-left"></i> Prev
          </button>
          <button class="btn btn-outline-secondary btn-sm"
            :disabled="(pagination.current_page || page) >= pagination.last_page"
            @click="loadSchools((pagination.current_page || page) + 1)">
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
            <i class="bi bi-buildings-fill text-teal me-2"></i>{{ editing ? 'Edit School' : 'Add School' }}
          </h5>
          <button class="btn-close" @click="showForm = false"></button>
        </div>

        <div v-if="formError" class="alert alert-danger">{{ formError }}</div>

        <label class="field"><span>Name *</span>
          <input v-model.trim="form.name" placeholder="e.g. IL POLEI" />
        </label>
        <div class="row g-2">
          <div class="col-6">
            <label class="field"><span>County *</span>
              <select v-model="form.county" @change="onFormCountyChange">
                <option value="">— Select county —</option>
                <option v-for="c in formCounties" :key="c" :value="c">{{ c }}</option>
              </select>
            </label>
          </div>
          <div class="col-6">
            <label class="field"><span>Sub-County *</span>
              <select v-model="form.sub_county" :disabled="!form.county" @change="onFormSubCountyChange">
                <option value="">— Select sub-county —</option>
                <option v-for="sc in formSubCounties" :key="sc" :value="sc">{{ sc }}</option>
              </select>
            </label>
          </div>
        </div>
        <label class="field"><span>Linked Location</span>
          <select v-model="form.location_id" :disabled="!form.sub_county">
            <option value="">— None —</option>
            <option v-for="l in formLocations" :key="l.id" :value="l.id">
              {{ l.location || l.name }}
            </option>
          </select>
        </label>
        <label class="field form-check-switch">
          <span>Partner school (visited by Tukio)</span>
          <div class="form-check form-switch mt-1">
            <input v-model="form.is_partner" class="form-check-input" type="checkbox" role="switch"
              id="partnerSwitch" />
          </div>
        </label>

        <div class="d-flex gap-2 mt-3">
          <button class="btn btn-primary flex-grow-1" :disabled="saving" @click="saveForm">
            <span v-if="saving" class="spinner-border spinner-border-sm me-1"></span>
            {{ editing ? 'Save Changes' : 'Create School' }}
          </button>
          <button class="btn btn-outline-secondary" @click="showForm = false">Cancel</button>
        </div>
      </div>
    </div>

    <!-- School detail modal -->
    <div v-if="detailSchool" class="loc-modal-backdrop" @click.self="detailSchool = null">
      <div class="loc-modal card card-feature p-4">
        <div class="d-flex justify-content-between align-items-start mb-3">
          <h5 class="fw-bold mb-0">
            <i class="bi bi-buildings-fill text-teal me-2"></i>{{ detailSchool.name }}
          </h5>
          <button class="btn-close" @click="detailSchool = null"></button>
        </div>

        <div v-if="loadingDetail" class="text-center text-muted py-2">
          <span class="spinner-border spinner-border-sm me-2"></span>Refreshing details…
        </div>

        <dl class="row mb-0 loc-detail">
          <dt class="col-5">County</dt>
          <dd class="col-7">{{ detailSchool.county || '—' }}</dd>
          <dt class="col-5">Sub-County</dt>
          <dd class="col-7">{{ detailSchool.sub_county || '—' }}</dd>
          <dt class="col-5">Linked Location</dt>
          <dd class="col-7 fw-semibold">{{ linkedLocationName(detailSchool) }}</dd>
          <dt class="col-5">Division</dt>
          <dd class="col-7">{{ detailSchool.location?.division || '—' }}</dd>
          <dt class="col-5">Sub-Locations</dt>
          <dd class="col-7">{{ Array.isArray(detailSchool.location?.sub_locations) ?
            detailSchool.location.sub_locations.join(', ') : (detailSchool.location?.sub_locations || '—') }}</dd>
          <dt class="col-5">Partner School</dt>
          <dd class="col-7">
            <span v-if="detailSchool.is_partner" class="badge rounded-pill partner-badge">
              <i class="bi bi-star-fill me-1"></i>Partner
            </span>
            <span v-else class="text-muted">No</span>
          </dd>
          <dt class="col-5">ID</dt>
          <dd class="col-7">{{ detailSchool.id }}</dd>
        </dl>

        <div v-if="isAdmin" class="d-flex gap-2 mt-3">
          <button class="btn btn-primary flex-grow-1" @click="openEdit(detailSchool); detailSchool = null">
            <i class="bi bi-pencil me-1"></i>Edit School
          </button>
          <button class="btn btn-outline-danger" @click="removeSchool(detailSchool); detailSchool = null">
            <i class="bi bi-trash me-1"></i>Delete
          </button>
        </div>
      </div>
    </div>
  </div>
</template>
