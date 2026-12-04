<script setup>
import { onMounted, onBeforeUnmount, ref } from 'vue'
import { useAuthStore } from '../stores/auth'
import AppHeader from '../components/AppHeader.vue'
import AppFooter from '../components/AppFooter.vue'

const auth = useAuthStore()

const carouselEl = ref(null)
let carouselInstance = null

onMounted(() => {
  if (carouselEl.value && window.bootstrap?.Carousel) {
    carouselInstance = new window.bootstrap.Carousel(carouselEl.value, {
      interval: 6000,
      ride: 'carousel',
    })
  }
})

onBeforeUnmount(() => carouselInstance?.dispose())

function goTo(id) {
  document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' })
}
</script>

<template>
  <div class="landing">
    <AppHeader />

    <!-- ============ HERO SLIDER ============ -->
    <div ref="carouselEl" id="heroCarousel" class="carousel slide carousel-fade hero-carousel" data-bs-ride="carousel" data-bs-interval="6000">
      <div class="carousel-indicators">
        <button type="button" data-bs-target="#heroCarousel" data-bs-slide-to="0" class="active" aria-current="true" aria-label="Slide 1"></button>
        <button type="button" data-bs-target="#heroCarousel" data-bs-slide-to="1" aria-label="Slide 2"></button>
        <button type="button" data-bs-target="#heroCarousel" data-bs-slide-to="2" aria-label="Slide 3"></button>
      </div>

      <div class="carousel-inner">
        <!-- Slide 1 -->
        <div class="carousel-item active">
          <div class="hero-slide s1"></div>
          <div class="hero-caption">
            <div class="container">
              <div class="carousel-caption-static text-start pb-0" style="max-width: 760px;">
                <span class="hero-badge">Imarisha Maisha · Laikipia North</span>
                <h1>Proactive Protection for Every Girl in Laikipia North</h1>
                <p class="lead mt-3">
                  A closed, secure mobile monitoring ecosystem connecting Community Champions,
                  the Department of Children's Services (DCS), and partner networks to safeguard
                  Alternative Rite of Passage (ARP) graduates in real time.
                </p>
                <div class="d-flex flex-wrap gap-3 mt-4">
                  <RouterLink to="/login" class="btn btn-accent btn-lg px-4">
                    <i class="bi bi-shield-lock-fill me-2"></i>Field Champion Login
                  </RouterLink>
                  <a href="#how-it-works" class="btn btn-outline-light-t btn-lg px-4" @click.prevent="goTo('how-it-works')">
                    Learn How It Works <i class="bi bi-arrow-right ms-1"></i>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Slide 2 -->
        <div class="carousel-item">
          <div class="hero-slide s2"></div>
          <div class="hero-caption">
            <div class="container">
              <div class="carousel-caption-static text-start pb-0" style="max-width: 760px;">
                <span class="hero-badge">Offline-First · Built for the Last Mile</span>
                <h1>Tracking That Works Even When the Network Doesn't</h1>
                <p class="lead mt-3">
                  Tukio runs on basic smartphones as a lightweight PWA. Champions complete
                  protection check-ins offline and the platform auto-syncs securely the moment
                  connectivity returns.
                </p>
                <div class="d-flex flex-wrap gap-3 mt-4">
                  <a href="#about" class="btn btn-accent btn-lg px-4" @click.prevent="goTo('about')">
                    <i class="bi bi-people-fill me-2"></i>1,500 Graduates, One Register
                  </a>
                  <a href="#how-it-works" class="btn btn-outline-light-t btn-lg px-4" @click.prevent="goTo('how-it-works')">
                    Explore the Workflow <i class="bi bi-arrow-right ms-1"></i>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Slide 3 -->
        <div class="carousel-item">
          <div class="hero-slide s3"></div>
          <div class="hero-caption">
            <div class="container">
              <div class="carousel-caption-static text-start pb-0" style="max-width: 760px;">
                <span class="hero-badge">From Alert to Action</span>
                <h1>Structured Check-ins. Rapid Risk Response.</h1>
                <p class="lead mt-3">
                  A built-in risk engine flags Yellow concerns and Red emergencies instantly —
                  coordinating Champions, Sub-County DCS and OMDC behind one shared, confidential
                  caseload.
                </p>
                <div class="d-flex flex-wrap gap-3 mt-4">
                  <a href="#governance" class="btn btn-accent btn-lg px-4" @click.prevent="goTo('governance')">
                    <i class="bi bi-diagram-3-fill me-2"></i>See the Governance Model
                  </a>
                  <a href="#partners" class="btn btn-outline-light-t btn-lg px-4" @click.prevent="goTo('partners')">
                    Meet the Partners <i class="bi bi-arrow-right ms-1"></i>
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <button class="carousel-control-prev" type="button" data-bs-target="#heroCarousel" data-bs-slide="prev">
        <span class="carousel-control-prev-icon" aria-hidden="true"></span>
        <span class="visually-hidden">Previous</span>
      </button>
      <button class="carousel-control-next" type="button" data-bs-target="#heroCarousel" data-bs-slide="next">
        <span class="carousel-control-next-icon" aria-hidden="true"></span>
        <span class="visually-hidden">Next</span>
      </button>
    </div>

    <!-- ============ SECTION 1: CHALLENGE & SOLUTION ============ -->
    <section id="about" class="py-5 bg-tukio-light">
      <div class="container py-5">
        <div class="row align-items-center g-5">
          <div class="col-lg-6">
            <p class="section-tag">Section 01 · The Challenge &amp; The Solution</p>
            <h2 class="fw-bold display-6 mb-3 section-heading-blue">Bridging the Gap in Community Child Protection</h2>
            <p class="lead-muted fs-5">
              Historically, follow-up after Alternative Rites of Passage (ARP) relied on ad-hoc
              paper records and delayed communication, leaving young girls vulnerable to renewed
              risks like FGM and child marriage.
            </p>
            <p class="lead-muted">
              Tukio replaces manual gaps with a secure digital register and structured tracking
              designed specifically for remote pastoralist environments with limited connectivity.
            </p>
          </div>
          <div class="col-lg-6">
            <div class="row g-4">
              <div class="col-sm-6">
                <div class="card card-feature p-4">
                  <div class="icon-badge mb-3"><i class="bi bi-people-fill"></i></div>
                  <h5 class="fw-bold">Target Scope</h5>
                  <p class="mb-0 lead-muted small">
                    Designed to proactively track and support <strong>1,500 ARP graduates</strong>
                    across Laikipia North.
                  </p>
                </div>
              </div>
              <div class="col-sm-6">
                <div class="card card-feature p-4">
                  <div class="icon-badge amber mb-3"><i class="bi bi-wifi-off"></i></div>
                  <h5 class="fw-bold">Offline-First PWA</h5>
                  <p class="mb-0 lead-muted small">
                    Built to run on basic smartphones — Champions complete checks offline and
                    auto-sync when network coverage returns.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ============ SECTION 2: HOW IT WORKS ============ -->
    <section id="how-it-works" class="py-5">
      <div class="container py-5">
        <div class="text-center mb-5">
          <p class="section-tag">Section 02 · How Tukio Protects &amp; Responds</p>
          <h2 class="fw-bold display-6 section-heading-blue">From Regular Status Checks to Rapid Emergency Action</h2>
          <p class="lead-muted mx-auto mt-3" style="max-width: 720px;">
            Tukio is <strong>not a public hotline</strong>, but a dedicated preventive monitoring
            tool operated by trusted Community Champions.
          </p>
        </div>

        <div class="row g-4">
          <div class="col-lg-4">
            <div class="card card-feature p-4">
              <div class="d-flex align-items-center gap-3 mb-3">
                <div class="step-number">1</div>
                <div class="icon-badge"><i class="bi bi-person-check-fill"></i></div>
              </div>
              <h5 class="fw-bold">Enrolment &amp; Consent</h5>
              <p class="lead-muted mb-0">
                Secure registration of graduates with verified parent/guardian consent under
                Kenya Data Protection Act standards.
              </p>
            </div>
          </div>
          <div class="col-lg-4">
            <div class="card card-feature p-4">
              <div class="d-flex align-items-center gap-3 mb-3">
                <div class="step-number">2</div>
                <div class="icon-badge"><i class="bi bi-journal-check"></i></div>
              </div>
              <h5 class="fw-bold">Scheduled Check-ins</h5>
              <p class="lead-muted mb-0">
                Champions log school attendance, wellbeing indicators, and protection risks
                directly through lightweight offline forms.
              </p>
            </div>
          </div>
          <div class="col-lg-4">
            <div class="card card-feature p-4">
              <div class="d-flex align-items-center gap-3 mb-3">
                <div class="step-number">3</div>
                <div class="icon-badge red"><i class="bi bi-exclamation-triangle-fill"></i></div>
              </div>
              <h5 class="fw-bold">Automated Risk Alerts</h5>
              <p class="lead-muted mb-3">The built-in risk engine instantly flags concerns to coordinate timely support.</p>
              <div>
                <span class="alert-chip mb-2" style="background: #fff7df; color: #8a6100;">
                  <i class="bi bi-circle-half"></i> Yellow — Concern
                </span><br />
                <span class="alert-chip mt-2" style="background: #fdecee; color: #a02633;">
                  <i class="bi bi-exclamation-octagon-fill"></i> Red — Urgent High-Risk
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ============ SECTION 3: GOVERNANCE & PARTNERS ============ -->
    <section id="governance" class="py-5 bg-dark-teal text-white">
      <div class="container py-5">
        <div class="text-center mb-5">
          <p class="section-tag" style="color: var(--tukio-accent);">Section 03 · Cross-Sectoral Governance &amp; Handover</p>
          <h2 class="fw-bold display-6">A Unified Ecosystem for Long-Term Sustainability</h2>
          <p class="mx-auto mt-3" style="max-width: 720px; opacity: 0.85;">
            Success relies on close collaboration between child protection stakeholders, backed by
            strict <strong>Role-Based Access Control (RBAC)</strong> to ensure strict data privacy.
          </p>
        </div>
        <div class="row g-4">
          <div class="col-md-4">
            <div class="card card-feature h-100 p-4">
              <div class="icon-badge amber mb-3"><i class="bi bi-person-heart"></i></div>
              <h5 class="fw-bold">Community Champions</h5>
              <p class="lead-muted mb-0">Manage assigned local caseloads securely through the field portal.</p>
            </div>
          </div>
          <div class="col-md-4">
            <div class="card card-feature h-100 p-4">
              <div class="icon-badge mb-3"><i class="bi bi-building-shield"></i></div>
              <h5 class="fw-bold">Sub-County DCS &amp; OMDC</h5>
              <p class="lead-muted mb-0">Coordinate formal protection, rescue, and rehabilitation responses.</p>
            </div>
          </div>
          <div class="col-md-4">
            <div class="card card-feature h-100 p-4">
              <div class="icon-badge red mb-3"><i class="bi bi-arrow-left-right"></i></div>
              <h5 class="fw-bold">Government Handover</h5>
              <p class="lead-muted mb-0">
                Designed for ultimate institutional sustainability — culminating in a formal
                transfer of source code, technical documentation, and administration to
                <strong>Laikipia County DCS</strong>.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ============ FIELD LOGIN CTA ============ -->
    <section id="field-login" class="py-5">
      <div class="container py-4">
        <div class="bg-teal text-white rounded-4 p-5 text-center shadow">
          <h3 class="fw-bold">Trusted Champion? Access Your Secure Caseload</h3>
          <p class="mb-4" style="opacity: 0.85;">Authorised personnel only. All access is logged and role-restricted.</p>
          <RouterLink v-if="!auth.isAuthenticated" to="/login" class="btn btn-accent btn-lg px-5">
            <i class="bi bi-box-arrow-in-right me-2"></i>Field Champion Login
          </RouterLink>
          <RouterLink v-else to="/dashboard" class="btn btn-accent btn-lg px-5">
            <i class="bi bi-grid-1x2 me-2"></i>Open My Dashboard
          </RouterLink>
        </div>
      </div>
    </section>

    <!-- ============ LANDING FOOTER ============ -->
    <AppFooter />
  </div>
</template>
