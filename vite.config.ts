import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: 'assessment-dev-json-imports',
      apply: 'serve',
      enforce: 'pre',
      transform(code, id) {
        if (!id.endsWith('/shared/assessment/v1/authority.mjs')) return
        // Vite serves JSON imports as JS modules. Keep native JSON attributes
        // in the shared source for Node and the Edge Function.
        return code.replace(/(from\s+"[^"]+\.json")\s+with\s*\{\s*type:\s*"json",?\s*\}/g, '$1')
      },
    },
  ],
})
