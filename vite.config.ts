import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Use relative base so GitHub Pages subpath deployment works cleanly
export default defineConfig({
  base: './',
  plugins: [react()],
});
