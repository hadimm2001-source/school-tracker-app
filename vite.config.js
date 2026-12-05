import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// تهيئة Vite للنشر المباشر على GitHub Pages مع دعم Tailwind CSS v4
export default defineConfig({
  base: '/school-tracker-app/',
  plugins: [react(), tailwindcss()],
  build: {
    outDir: 'dist',
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom'],
          firebase: ['firebase/app', 'firebase/auth', 'firebase/firestore'],
          xlsx: ['xlsx'],
          exceljs: ['exceljs'],
        },
      },
    },
  },
});
