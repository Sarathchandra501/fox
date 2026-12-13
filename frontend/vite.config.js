import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const envAllowedHosts = (env.VITE_ALLOWED_HOSTS || '')
    .split(',')
    .map((h) => h.trim())
    .filter((h) => h && h !== 'true' && !h.startsWith('.'));

  // Keep Vite's DNS-rebinding protection enabled by only allowing explicit,
  // exact tunnel hostnames (never `allowedHosts: true` or broad wildcards).
  const allowedHosts = Array.from(
    new Set(['disallow-unenvied-strongly.ngrok-free.dev', ...envAllowedHosts])
  );

  return {
    plugins: [react()],
    esbuild: {
      loader: 'jsx',
      include: /src\/.*\.jsx?$/,
      exclude: []
    },
    optimizeDeps: {
      esbuildOptions: {
        loader: {
          '.js': 'jsx',
        },
      },
    },
    build: {
      chunkSizeWarningLimit: 600,
      rollupOptions: {
        output: {
          manualChunks: {
            three: ['three'],
            vendor: ['react', 'react-dom', 'react-router-dom', 'framer-motion', 'lucide-react', 'axios']
          }
        }
      }
    },
    server: {
      port: 5173,
      host: true,
      allowedHosts,
      proxy: {
        '/api': {
          target: 'http://localhost:8080',
          changeOrigin: true,
          secure: false,
        }
      }
    }
  };
});