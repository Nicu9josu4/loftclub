import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import { fileURLToPath, URL } from 'node:url'

// Extra pages that are NOT pre-rendered and NOT in the sitemap (noindex):
//   /admin/       booking admin panel   (admin/index.html → src/admin)
//   /bon/CODE     client receipt        (bon/index.html   → src/receipt)
const pages = {
  main: fileURLToPath(new URL('./index.html', import.meta.url)),
  admin: fileURLToPath(new URL('./admin/index.html', import.meta.url)),
  bon: fileURLToPath(new URL('./bon/index.html', import.meta.url))
}

// Dev server: /bon/K7M2-X9QA → bon/index.html (on Apache this is done by .htaccess)
const receiptRewrite = {
  name: 'receipt-rewrite',
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      if (/^\/bon\/[^/.?]+\/?(\?.*)?$/.test(req.url)) req.url = '/bon/index.html'
      next()
    })
  }
}

// VITE_BASE lets you deploy into a sub-folder on shared hosting,
// e.g. VITE_BASE=/new/ -> https://loftclub.md/new/
export default defineConfig(({ mode, isSsrBuild }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    base: env.VITE_BASE || '/',
    plugins: [vue(), receiptRewrite],
    resolve: {
      alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) }
    },
    build: {
      outDir: 'dist',
      assetsDir: 'assets',
      assetsInlineLimit: 4096,
      sourcemap: false,
      // the PDF library (receipt → "Download PDF") is ~1.7 MB but only loaded when that button is pressed
      chunkSizeWarningLimit: 1800,
      // the SSR build (pre-render) has its own entry; only the browser build has extra pages
      ...(isSsrBuild ? {} : { rollupOptions: { input: pages } })
    },
    server: {
      // Listen on all interfaces so other devices on the LAN can open
      // http://192.168.1.60:5174 (phones, tablets, other PCs)
      host: true,
      port: 5174,
      strictPort: true,
      // Booking API (PHP) runs in Docker during development: `npm run api`
      proxy: { '/api': 'http://localhost:8081' },
      // .vs is locked by Visual Studio on Windows; _legacy isn't part of the app
      watch: { ignored: ['**/.vs/**', '**/_legacy/**', '**/dist/**'] }
    },
    preview: { host: true, port: 5174 }
  }
})
