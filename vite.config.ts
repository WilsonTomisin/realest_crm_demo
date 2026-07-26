import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Absolute base: the app uses real paths (BrowserRouter), so assets must resolve
// from the root rather than relative to the current route. Serving `dist/` needs
// an SPA fallback rewriting unknown paths to index.html.
export default defineConfig({
  base: '/',
  plugins: [react()],
  server: { port: 5173, open: false },
});
