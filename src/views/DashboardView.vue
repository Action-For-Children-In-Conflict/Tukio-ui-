<script setup>
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { useAuthStore } from '../stores/auth'
import { useOfflineStore } from '../stores/offline'
import { api } from '../services/api'
import SchoolsPanel from '../components/SchoolsPanel.vue'
import GirlsPanel from '../components/GirlsPanel.vue'
import ConsentFormsPanel from '../components/ConsentFormsPanel.vue'

const auth = useAuthStore()
const offline = useOfflineStore()
const router = useRouter()

const sidebarOpen = ref(false)

const userInitial = computed(() => (auth.user?.name || 'C').charAt(0).toUpperCase())
const userName = computed(() => auth.user?.name || 'Community Champion')
const userRole = computed(() => auth.user?.role || 'Community Champion')

const navItems = [
  { id: 'overview', label: 'Overview', icon: 'bi-grid-1x2-fill' },
  { id: 'caseload', label: 'My Caseload', icon: 'bi-people-fill', badge: '24' },
  { id: 'checkins', label: 'Scheduled Check-ins', icon: 'bi-journal-check' },
  { id: 'alerts', label: 'Risk Alerts', icon: 'bi-exclamation-triangle-fill', badge: '3' },
  { id: 'locations', label: 'Locations', icon: 'bi-geo-alt-fill' },
  { id: 'schools', label: 'Schools', icon: 'bi-buildings-fill' },
  { id: 'girls', label: 'Girls (Beneficiaries)', icon: 'bi-people-fill' },
  { id: 'consent', label: 'Consent Forms', icon: 'bi-file-earmark-lock-fill', adminOnly: true },
  { id: 'reports', label: 'Reports', icon: 'bi-file-earmark-bar-graph-fill' },
]

const activeSection = ref('overview')
const sectionTitles = {
  overview: 'Overview',
  caseload: 'My Caseload',
  checkins: 'Scheduled Check-ins',
  alerts: 'Risk Alerts',
  locations: 'Locations Register',
  schools: 'Schools Register',
  girls: 'Girls (Beneficiaries)',
  consent: 'Consent Forms',
  reports: 'Reports',
}

const isAdminUser = computed(() => ['Admin', 'superadmin', 'admin'].includes(auth.user?.role || ''))

const visibleNavItems = computed(() => navItems.filter((i) => !i.adminOnly || isAdminUser.value))

function setSection(id) {
  activeSection.value = id
  sidebarOpen.value = false
}

/* ---------- Locations tab ---------- */
const filters = ref({ county: '', sub_county: '', division: '', location: '', search: '', per_page: 25 })
const options = ref({ counties: [], sub_counties: [], divisions: [], locations: [] })
const locations = ref([])
const pagination = ref(null)
const loadingLocations = ref(false)
const locationsError = ref('')
const selectedLocation = ref(null)
const loadingDetail = ref(false)
const currentPage = ref(1)

async function loadOptions() {
  try {
    const params = {}
    if (filters.value.county) params.county = filters.value.county
    if (filters.value.sub_county) params.sub_county = filters.value.sub_county
    if (filters.value.division) params.division = filters.value.division
    options.value = await api.getLocationOptions(params)
  } catch (e) {
    options.value = { counties: [], sub_counties: [], divisions: [], locations: [] }
  }
}

async function loadLocations(page = 1) {
  loadingLocations.value = true
  locationsError.value = ''
  currentPage.value = page
  try {
    const params = { page, per_page: filters.value.per_page }
    for (const key of ['county', 'sub_county', 'division', 'location', 'search']) {
      if (filters.value[key]) params[key] = filters.value[key]
    }
    const data = await api.getLocations(params)
    // Normalise the many possible pagination shapes into { rows, pagination }
    let rows = []
    let meta = null
    if (Array.isArray(data)) {
      rows = data
    } else if (Array.isArray(data?.data)) {
      rows = data.data
      meta = data.meta || data.pagination || (data.current_page ? data : null)
    } else if (Array.isArray(data?.data?.data)) {
      rows = data.data.data
      meta = data.data.meta || data.data
    } else if (Array.isArray(data?.locations)) {
      rows = data.locations
      meta = data.meta || null
    }
    locations.value = rows
    pagination.value = meta && meta.last_page ? meta : null
  } catch (e) {
    locationsError.value = e.message || 'Failed to load locations.'
    locations.value = []
  } finally {
    loadingLocations.value = false
  }
}

async function openLocation(loc) {
  loadingDetail.value = true
  selectedLocation.value = null
  try {
    selectedLocation.value = await api.getLocation(loc.id ?? loc)
  } catch (e) {
    selectedLocation.value = { ...loc, _error: e.message }
  } finally {
    loadingDetail.value = false
  }
}

function resetFilters() {
  filters.value = { county: '', sub_county: '', division: '', location: '', search: '', per_page: 25 }
  loadOptions()
  loadLocations(1)
}

// Cascading: when a parent filter changes, clear and reload its children
watch(() => filters.value.county, () => {
  filters.value.sub_county = ''
  filters.value.division = ''
  filters.value.location = ''
  loadOptions()
})
watch(() => filters.value.sub_county, () => {
  filters.value.division = ''
  filters.value.location = ''
  loadOptions()
})
watch(() => filters.value.division, () => {
  filters.value.location = ''
  loadOptions()
})

let searchTimer = null
watch(() => filters.value.search, () => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => loadLocations(1), 400)
})

onMounted(() => {
  loadOptions()
  loadLocations(1)
})

// Re-fetch when the Locations tab is opened in case the first load failed
watch(activeSection, (id) => {
  if (id === 'locations' && !locations.value.length && !loadingLocations.value) {
    loadOptions()
    loadLocations(1)
  }
})

/* ---------- Overview data ---------- */
const stats = [
  { label: 'Active Cases', value: '24', icon: 'bi-people-fill', tone: 'teal' },
  { label: 'Check-ins This Week', value: '18', icon: 'bi-journal-check', tone: 'amber' },
  { label: 'Yellow Alerts', value: '2', icon: 'bi-circle-half', tone: 'yellow' },
  { label: 'Red Alerts', value: '1', icon: 'bi-exclamation-octagon-fill', tone: 'red' },
]

const recentActivity = [
  { icon: 'bi-journal-check', tone: 'teal', title: 'Check-in completed — Amina W.', time: 'Today, 09:14', note: 'School attendance confirmed, wellbeing stable.' },
  { icon: 'bi-exclamation-triangle-fill', tone: 'red', title: 'Red alert raised — Grace N.', time: 'Yesterday, 16:40', note: 'Escalated to Sub-County DCS for urgent follow-up.' },
  { icon: 'bi-person-plus-fill', tone: 'amber', title: 'New graduate enrolled — Sarah K.', time: 'Yesterday, 11:02', note: 'Guardian consent verified, added to caseload.' },
  { icon: 'bi-cloud-check-fill', tone: 'teal', title: 'Offline forms synced', time: '2 days ago', note: '6 queued check-ins uploaded successfully.' },
]

async function handleLogout() {
  try {
    await auth.logout()
  } catch {
    auth.clearAuth?.()
  } finally {
    sidebarOpen.value = false
    router.push('/login').catch(() => {})
  }
}
</script>

<template>
  <div class="dashboard-shell">
    <!-- ============ SIDEBAR ============ -->
    <aside class="dash-sidebar" :class="{ open: sidebarOpen }">
      <div class="sidebar-brand">
        <RouterLink to="/" class="brand-link">tukio<span class="dot">.</span></RouterLink>
        <span class="brand-sub">Field Portal</span>
      </div>

      <nav class="sidebar-nav">
        <p class="sidebar-heading">Monitor</p>
        <button v-for="item in visibleNavItems" :key="item.id" class="sidebar-item"
          :class="{ active: activeSection === item.id }" @click="setSection(item.id)">
          <i class="bi me-2" :class="item.icon"></i>
          <span>{{ item.label }}</span>
          <span v-if="item.badge" class="sidebar-badge" :class="{ danger: item.id === 'alerts' }">{{ item.badge
            }}</span>
        </button>

        <p class="sidebar-heading">Account</p>
        <button class="sidebar-item" @click="setSection('settings')">
          <i class="bi bi-gear-fill me-2"></i><span>Settings</span>
        </button>
        <button class="sidebar-item text-danger-emphasis" @click="handleLogout">
          <i class="bi bi-box-arrow-left me-2"></i><span>Logout</span>
        </button>
      </nav>

      <div class="sidebar-footer">
        <div class="sidebar-user">
          <div class="avatar">{{ userInitial }}</div>
          <div>
            <p class="user-name mb-0">{{ userName }}</p>
            <p class="user-role mb-0">{{ userRole }}</p>
          </div>
        </div>
      </div>
    </aside>

    <!-- Backdrop for mobile -->
    <div v-if="sidebarOpen" class="sidebar-backdrop" @click="sidebarOpen = false"></div>

    <!-- ============ MAIN ============ -->
    <div class="dash-main">
      <!-- Topbar -->
      <header class="dash-topbar">
        <button class="hamburger" aria-label="Toggle menu" @click="sidebarOpen = !sidebarOpen">
          <i class="bi bi-list"></i>
        </button>

        <div class="status-pill" :class="offline.online ? 'ok' : 'off'">
          <template v-if="offline.online">
            <i class="bi bi-cloud-check-fill me-1"></i>
            <template v-if="offline.syncing">Syncing…</template>
            <template v-else-if="offline.pending > 0">{{ offline.pending }} pending</template>
            <template v-else>Online</template>
          </template>
          <template v-else><i class="bi bi-wifi-off me-1"></i>Offline</template>
        </div>

        <div class="topbar-user ms-auto d-flex align-items-center gap-2">
          <span class="topbar-name d-none d-sm-inline">{{ userName }}</span>
          <div class="avatar sm">{{ userInitial }}</div>
          <button class="btn btn-sm btn-outline-danger" title="Logout" @click="handleLogout">
            <i class="bi bi-box-arrow-left"></i>
          </button>
        </div>
      </header>

      <!-- Content -->
      <main class="dash-content">
        <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
          <div>
            <h1 class="dash-title mb-1">{{ sectionTitles[activeSection] || 'Dashboard' }}</h1>
            <p class="text-muted mb-0 small">
              {{ activeSection === 'locations' ? 'Browse the official location register for case assignment.'
                : activeSection === 'schools' ? 'Laikipia County primary schools — partner schools are flagged for Tukio visits.'
                : " your caseload today." }}
            </p>
          </div>
          <button v-if="activeSection === 'overview'" class="btn btn-accent px-4">
            <i class="bi bi-plus-lg me-1"></i>New Check-in
          </button>
        </div>

        <!-- ================= OVERVIEW ================= -->
        <template v-if="activeSection === 'overview'">
          <div class="row g-3 mb-4">
            <div v-for="s in stats" :key="s.label" class="col-6 col-lg-3">
              <div class="card stat-card">
                <div class="d-flex align-items-center gap-3">
                  <div class="icon-badge"
                    :class="s.tone === 'amber' ? 'amber' : s.tone === 'red' ? 'red' : s.tone === 'yellow' ? 'yellow' : ''">
                    <i class="bi" :class="s.icon"></i>
                  </div>
                  <div>
                    <p class="stat-value mb-0">{{ s.value }}</p>
                    <p class="stat-label mb-0">{{ s.label }}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="card card-feature p-4">
            <div class="d-flex justify-content-between align-items-center mb-3">
              <h5 class="fw-bold mb-0">Recent Activity</h5>
              <a href="#" class="text-teal small fw-semibold" @click.prevent>View all <i
                  class="bi bi-arrow-right"></i></a>
            </div>
            <ul class="list-unstyled activity-list mb-0">
              <li v-for="(a, i) in recentActivity" :key="i" class="activity-item">
                <div class="icon-badge sm" :class="a.tone === 'red' ? 'red' : a.tone === 'amber' ? 'amber' : ''">
                  <i class="bi" :class="a.icon"></i>
                </div>
                <div class="flex-grow-1">
                  <p class="fw-semibold mb-0">{{ a.title }}</p>
                  <p class="text-muted small mb-0">{{ a.note }}</p>
                </div>
                <span class="text-muted small text-nowrap">{{ a.time }}</span>
              </li>
            </ul>
          </div>
        </template>

        <!-- ================= LOCATIONS ================= -->
        <template v-else-if="activeSection === 'locations'">
          <!-- Locations card (filters + table together) -->
          <div class="card card-feature p-4">
            <div class="d-flex justify-content-between align-items-center mb-3">
              <h5 class="fw-bold mb-0">
                <i class="bi bi-geo-alt-fill text-teal me-2"></i>Locations
                <span v-if="pagination?.total != null" class="text-muted fw-normal fs-6">({{ pagination.total }}
                  total)</span>
              </h5>
            </div>

            <!-- Filters -->
            <div class="row g-3 mb-3">
              <div class="col-md-4 col-lg-2">
                <label class="field"><span>County</span>
                  <select v-model="filters.county">
                    <option value="">All counties</option>
                    <option v-for="c in options.counties" :key="c" :value="c">{{ c }}</option>
                  </select>
                </label>
              </div>
              <div class="col-md-4 col-lg-2">
                <label class="field"><span>Sub-County</span>
                  <select v-model="filters.sub_county" :disabled="!filters.county">
                    <option value="">All sub-counties</option>
                    <option v-for="sc in options.sub_counties" :key="sc" :value="sc">{{ sc }}</option>
                  </select>
                </label>
              </div>
              <div class="col-md-4 col-lg-2">
                <label class="field"><span>Division</span>
                  <select v-model="filters.division" :disabled="!filters.sub_county && !filters.county">
                    <option value="">All divisions</option>
                    <option v-for="d in options.divisions" :key="d" :value="d">{{ d }}</option>
                  </select>
                </label>
              </div>
              <div class="col-md-6 col-lg-2">
                <label class="field"><span>Location</span>
                  <select v-model="filters.location" :disabled="!filters.division">
                    <option value="">All locations</option>
                    <option v-for="l in options.locations" :key="l.id ?? l" :value="l.location ?? l">{{ l.location ?? l
                      }}</option>
                  </select>
                </label>
              </div>
              <div class="col-md-6 col-lg-2">
                <label class="field"><span>Search</span>
                  <input v-model.trim="filters.search" type="search" placeholder="Search locations…" />
                </label>
              </div>
              <div class="col-6 col-lg-2 d-flex align-items-end gap-2">
                <button class="btn btn-primary flex-grow-1" :disabled="loadingLocations" @click="loadLocations(1)">
                  <span v-if="loadingLocations" class="spinner-border spinner-border-sm me-1"></span>
                  Filter
                </button>
                <button class="btn btn-outline-secondary" title="Reset filters" @click="resetFilters">
                  <i class="bi bi-arrow-counterclockwise"></i>
                </button>
              </div>
            </div>

            <div v-if="locationsError" class="alert alert-danger">{{ locationsError }}</div>

            <div class="table-responsive">
              <table class="table locations-table align-middle mb-0">
                <thead>
                  <tr>
                    <th>County</th>
                    <th>Sub-County</th>
                    <th>Division</th>
                    <th>Location</th>
                    <th>Sub-Locations</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  <tr v-if="loadingLocations">
                    <td colspan="6" class="text-center text-muted py-4">
                      <span class="spinner-border spinner-border-sm me-2"></span>Loading locations…
                    </td>
                  </tr>
                  <tr v-else-if="!locations.length">
                    <td colspan="6" class="text-center text-muted py-4">No locations match the current filters.</td>
                  </tr>
                </tbody>
                <tbody v-if="!loadingLocations">
                  <tr v-for="loc in locations" :key="loc.id" class="location-row" @click="openLocation(loc)">
                    <td>{{ loc.county }}</td>
                    <td>{{ loc.sub_county }}</td>
                    <td>{{ loc.division }}</td>
                    <td class="fw-semibold">{{ loc.location }}</td>
                    <td>{{ Array.isArray(loc.sub_locations) ? loc.sub_locations.join(', ') : (loc.sub_locations || '—')
                      }}</td>
                    <td class="text-end"><i class="bi bi-chevron-right text-muted"></i></td>
                  </tr>
                </tbody>
              </table>
            </div>

            <!-- Pagination -->
            <div v-if="pagination && (pagination.last_page > 1 || pagination.total > filters.per_page)"
              class="d-flex flex-wrap justify-content-between align-items-center mt-3 gap-2">
              <span class="text-muted small">
                Page {{ pagination.current_page || currentPage }} of {{ pagination.last_page || '?' }}
              </span>
              <div class="btn-group">
                <button class="btn btn-outline-secondary btn-sm"
                  :disabled="(pagination.current_page || currentPage) <= 1"
                  @click="loadLocations((pagination.current_page || currentPage) - 1)">
                  <i class="bi bi-chevron-left"></i> Prev
                </button>
                <button class="btn btn-outline-secondary btn-sm"
                  :disabled="pagination.last_page && (pagination.current_page || currentPage) >= pagination.last_page"
                  @click="loadLocations((pagination.current_page || currentPage) + 1)">
                  Next <i class="bi bi-chevron-right"></i>
                </button>
              </div>
            </div>
          </div>

          <!-- Location detail modal -->
          <div v-if="selectedLocation || loadingDetail" class="loc-modal-backdrop"
            @click.self="selectedLocation = null">
            <div class="loc-modal card card-feature p-4">
              <div class="d-flex justify-content-between align-items-start mb-3">
                <h5 class="fw-bold mb-0"><i class="bi bi-geo-alt-fill text-teal me-2"></i>Location Detail</h5>
                <button class="btn-close" @click="selectedLocation = null"></button>
              </div>
              <div v-if="loadingDetail" class="text-center text-muted py-4">
                <span class="spinner-border spinner-border-sm me-2"></span>Loading…
              </div>
              <template v-else-if="selectedLocation">
                <dl class="row mb-0 loc-detail">
                  <dt class="col-5">County</dt>
                  <dd class="col-7">{{ selectedLocation.county }}</dd>
                  <dt class="col-5">Sub-County</dt>
                  <dd class="col-7">{{ selectedLocation.sub_county }}</dd>
                  <dt class="col-5">Division</dt>
                  <dd class="col-7">{{ selectedLocation.division }}</dd>
                  <dt class="col-5">Location</dt>
                  <dd class="col-7 fw-semibold">{{ selectedLocation.location }}</dd>
                  <dt class="col-5">Sub-Locations</dt>
                  <dd class="col-7">{{ Array.isArray(selectedLocation.sub_locations) ?
                    selectedLocation.sub_locations.join(', ') : (selectedLocation.sub_locations || '—') }}</dd>
                  <dt class="col-5">ID</dt>
                  <dd class="col-7">{{ selectedLocation.id }}</dd>
                </dl>
              </template>
            </div>
          </div>
        </template>

        <!-- ================= SCHOOLS ================= -->
        <template v-else-if="activeSection === 'schools'">
          <SchoolsPanel />
        </template>

        <!-- ================= GIRLS ================= -->
        <template v-else-if="activeSection === 'girls'">
          <GirlsPanel />
        </template>

        <!-- ================= CONSENT FORMS (Admin/superadmin) ================= -->
        <template v-else-if="activeSection === 'consent'">
          <ConsentFormsPanel />
        </template>

        <!-- ================= PLACEHOLDER SECTIONS ================= -->
        <template v-else>
          <div class="card card-feature p-5 text-center">
            <div class="icon-badge mx-auto mb-3"><i class="bi bi-hourglass-split"></i></div>
            <h5 class="fw-bold">{{ sectionTitles[activeSection] }}</h5>
            <p class="text-muted mb-0">This module is coming soon. The {{ sectionTitles[activeSection] }} views will
              appear here.</p>
          </div>
        </template>
      </main>
    </div>
  </div>
</template>
