import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  base: './',
  plugins: [react()],
  server: {
    port: 5173,
    open: false,
    watch: {
      // 排除上传副本与 Office 临时文件，避免 WPS 锁文件导致文件监听崩溃
      ignored: ['**/上传github/**', '**/*.kdtmp', '**/*.docx'],
    },
  },
});
