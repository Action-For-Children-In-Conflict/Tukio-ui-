<script setup>
function goTo(id) {
  const el = document.getElementById(id)
  if (el) {
    el.scrollIntoView({ behavior: 'smooth' })
  } else {
    window.location.href = `/#${id}`
  }
}
</script>

<template>
  <!-- ============ LANDING FOOTER ============ -->
  <footer class="bg-dark-teal text-white pt-5 pb-3">
    <div class="container">
      <div class="row g-4 pb-4">
        <div class="col-lg-4">
          <h5 class="fw-bold">tukio<span style="color: var(--tukio-accent);">.</span></h5>
          <p class="small" style="opacity: 0.8;">
            Tukio is a digital protection infrastructure component under the
            <strong>"Imarisha Maisha"</strong> project (01.09.2026 – 28.02.2029) implemented by
            Action for Children in Conflict (AfCiC).
          </p>
        </div>
        <div class="col-lg-3 col-6">
          <h6 class="fw-bold mb-3">Quick Links</h6>
          <ul class="list-unstyled small d-grid gap-2">
            <li><a href="#about" @click.prevent="goTo('about')"><i class="bi bi-lock-fill me-2"></i>Privacy &amp; Data
                Protection</a></li>
            <li><a href="#how-it-works" @click.prevent="goTo('how-it-works')"><i
                  class="bi bi-file-earmark-text me-2"></i>Safeguarding SOPs</a></li>
            <li><a href="#governance" @click.prevent="goTo('governance')"><i class="bi bi-activity me-2"></i>System
                Status</a></li>
            <li>
              <RouterLink to="/login"><i class="bi bi-gear-fill me-2"></i>Admin Portal</RouterLink>
            </li>
          </ul>
        </div>
        <div class="col-lg-5">
          <h6 class="fw-bold mb-3">Partners</h6>
          <p class="small" style="opacity: 0.8;">
            Supported by Action for Children in Conflict (AfCiC), Sub-County Department of
            Children's Services (DCS), and One More Day for Children Foundation (OMDC).
          </p>
        </div>
      </div>
      <div class="footer-bottom pt-3 small text-center" style="opacity: 0.75;">
        © 2026 Tukio Platform. All rights reserved. Built for secure community protection in Kenya.
      </div>
    </div>
  </footer>
</template>
