import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5501,
    allowedHosts: true,
    proxy: {
      '/accounts': 'http://localhost:8765',
      '/proxies': 'http://localhost:8765',
      '/campaigns': 'http://localhost:8765',
      '/ai-prompts': 'http://localhost:8765',
      '/chats': 'http://localhost:8765',
      '/parser': 'http://localhost:8765',
      '/settings': 'http://localhost:8765',
      '/health': 'http://localhost:8765',
    },
  },
})
