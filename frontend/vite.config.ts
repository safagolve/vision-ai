import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Serve index.html for every unknown route so React Router works on refresh
    historyApiFallback: true,
    host: 'localhost',
    port: 5173,
  },
})
