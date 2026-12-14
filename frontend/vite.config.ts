import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

const dropUnusedWasm = (): Plugin => ({
  name: 'drop-unused-wasm',
  generateBundle(_, bundle) {
    for (const file of Object.keys(bundle)) if (file.endsWith('.wasm')) delete bundle[file]
  },
})

export default defineConfig({
  plugins: [react(), tailwindcss(), dropUnusedWasm()],
  worker: { format: 'es', plugins: () => [dropUnusedWasm()] },
  optimizeDeps: { include: ['@huggingface/transformers', 'motion/react'] },
  build: { chunkSizeWarningLimit: 1200 },
})
