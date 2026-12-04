<script setup>
import { onMounted, onBeforeUnmount, ref } from 'vue'
import { useAuthStore } from '../stores/auth'
import { useOfflineStore } from '../stores/offline'

const auth = useAuthStore()
const offline = useOfflineStore()

const navbarEl = ref(null)

function onScroll() {
  if (navbarEl.value) navbarEl.value.classList.toggle('scrolled', window.scrollY > 40)
}

onMounted(() => window.addEventListener('scroll', onScroll))
onBeforeUnmount(() => window.removeEventListener('scroll', onScroll))

function goTo(id) {
  const el = document.getElementById(id)
  if (el) {
    el.scrollIntoView({ behavior: 'smooth' })
  } else {
    // Section not on this page — go home and let the hash land there.
    window.location.href = `/#${id}`
  }
}
</script>

<template>
  <header>
    <!-- Offline sync banner -->
    <div class="tukio-status-banner" :class="offline.online ? 'ok' : 'off'">
      <template v-if="offline.online">
        <template v-if="offline.syncing">Syncing queued forms…</template>
        <template v-else-if="offline.pending > 0">
          {{ offline.pending }} form{{ offline.pending === 1 ? '' : 's' }} waiting to sync
          <button class="banner-btn" @click="offline.sync()">Sync now</button>
        </template>
        <template v-else>Online</template>
      </template>
      <template v-else>Offline — check-ins will be sent when connection returns</template>
    </div>

    <!-- ============ NAVBAR ============ -->
    <nav ref="navbarEl" class="navbar navbar-expand-lg navbar-dark fixed-top tukio-nav">
      <div class="container">
        <RouterLink class="navbar-brand fs-4" to="/">tukio<span class="dot">.</span></RouterLink>
        <button
          class="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#navMenu"
          aria-controls="navMenu"
          aria-expanded="false"
          aria-label="Toggle navigation"
        >
          <span class="navbar-toggler-icon"></span>
        </button>
        <div id="navMenu" class="collapse navbar-collapse">
          <ul class="navbar-nav ms-auto align-items-lg-center gap-lg-2">
            <li class="nav-item"><RouterLink class="nav-link" to="/">Home</RouterLink></li>
            <li class="nav-item"><a class="nav-link" href="#about" @click.prevent="goTo('about')">About</a></li>
            <li class="nav-item"><a class="nav-link" href="#how-it-works" @click.prevent="goTo('how-it-works')">How It Works</a></li>
            <li class="nav-item"><a class="nav-link" href="#governance" @click.prevent="goTo('governance')">Partners &amp; Governance</a></li>
            <li class="nav-item ms-lg-3" v-if="!auth.isAuthenticated">
              <RouterLink class="btn btn-accent btn-sm px-3 py-2" to="/login">
                <i class="bi bi-shield-lock me-1"></i>Field Portal Login
              </RouterLink>
            </li>
            <li class="nav-item ms-lg-3" v-else>
              <RouterLink class="btn btn-accent btn-sm px-3 py-2" to="/dashboard">
                <i class="bi bi-grid-1x2 me-1"></i>My Dashboard
              </RouterLink>
            </li>
          </ul>
        </div>
      </div>
    </nav>
  </header>
</template>
