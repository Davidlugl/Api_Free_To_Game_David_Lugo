import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react-swc'

// Monta la API de server/ en el mismo puerto que la web (npm run dev y npm run preview)
function backend() {
  const mount = async (server) => {
    const { createApp } = await import('./server/app.js')
    const { handler, close } = await createApp()
    server.middlewares.use(handler)
    server.httpServer?.once('close', close)
  }
  return { name: 'backend', configureServer: mount, configurePreviewServer: mount }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), backend()],
})
