import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [vue()],
  server: {
    proxy: {
      // Same-origin proxy so Sanctum CSRF/session cookies work during dev.
      '/api': {
        target: 'http://tukio.test',
        changeOrigin: true,
      },
      '/sanctum': {
        target: 'http://tukio.test',
        changeOrigin: true,
      },
    },
  },
})
