import { defineConfig, loadEnv } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import { seoPrerender } from './build/seoPrerender'

export default defineConfig(({ mode }) => {
  // VITE_API_BASE_URL from the environment (Vercel) or .env; the prerender reads public lists from it.
  const env = loadEnv(mode, process.cwd(), ['VITE_', 'SEO_'])
  return {
    plugins: [
      tailwindcss(),
      // SEO_PRERENDER_OFFLINE=1 skips the API (static pages only), e.g. for offline builds.
      seoPrerender({ apiBase: env.SEO_PRERENDER_OFFLINE === '1' ? '' : env.VITE_API_BASE_URL }),
    ],
    build: {
      rollupOptions: {
        output: {
          manualChunks: {
            vendor: ['react', 'react-dom'],
          },
        },
      },
    },
  }
})
