import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'

// VITE_BASE lets you deploy into a sub-folder on shared hosting,
// e.g. VITE_BASE=/new/ -> https://loftclub.md/new/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    base: env.VITE_BASE || '/',
    plugins: [vue()],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) }
    },
    build: {
      outDir: 'dist',
      assetsDir: 'assets',
      assetsInlineLimit: 4096,
      sourcemap: false
    },
    server: {
      // Listen on all interfaces so other devices on the LAN can open
      // http://192.168.1.60:5174 (phones, tablets, other PCs)
      host: true,
      port: 5174,
      strictPort: true,
      // .vs is locked by Visual Studio on Windows; _legacy isn't part of the app
      watch: { ignored: ['**/.vs/**', '**/_legacy/**', '**/dist/**'] }
    },
    preview: { host: true, port: 5174 }
  }
})
