import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// `base: './'` keeps asset URLs relative so the build works on any static host
// (GitHub Pages included). Routing is hash-based, so no server rewrites are needed.
export default defineConfig({
  base: './',
  plugins: [react()],
});
