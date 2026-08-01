import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5180,
    proxy: {
      // 语音对话后端（backend/，uvicorn 端口 8100）
      '/api': 'http://localhost:8100',
      '/static': 'http://localhost:8100',
    },
  },
})
