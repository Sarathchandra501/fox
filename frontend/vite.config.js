import { defineConfig, loadEnv, transformWithOxc } from 'vite';
import react from '@vitejs/plugin-react';

function jsAsJsxPlugin() {
  return {
    name: 'treat-js-files-as-jsx',
    enforce: 'pre',
    async transform(code, id) {
      if (!/\/src\/.*\.js$/.test(id.replace(/\\/g, '/'))) return null;
      return transformWithOxc(code, id, {
        lang: 'jsx',
        jsx: { runtime: 'automatic' }
      });
    }
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const envAllowedHosts = (env.VITE_ALLOWED_HOSTS || '')
    .split(',')
    .map((h) => h.trim())
    .filter((h) => h && h !== 'true' && !h.startsWith('.'));

  // Keep Vite's DNS-rebinding protection enabled by only allowing explicit
  // hostnames configured via VITE_ALLOWED_HOSTS (never broad wildcards).
  const allowedHosts = envAllowedHosts.length > 0 ? Array.from(new Set(envAllowedHosts)) : undefined;

  return {
    plugins: [jsAsJsxPlugin(), react()],
    optimizeDeps: {
      rolldownOptions: {
        moduleTypes: {
          '.js': 'jsx'
        }
      }
    },
    build: {
      chunkSizeWarningLimit: 600,
      sourcemap: 'hidden',
      rolldownOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/three')) return 'three';
            if (id.includes('node_modules/framer-motion')) return 'motion';
            if (id.includes('node_modules/lucide-react')) return 'icons';
            if (id.includes('node_modules/axios')) return 'http';
            if (
              id.includes('node_modules/react/') ||
              id.includes('node_modules/react-dom/') ||
              id.includes('node_modules/react-router') ||
              id.includes('node_modules/scheduler/')
            ) {
              return 'react-vendor';
            }
          }
        }
      }
    },
    server: {
      port: 5173,
      host: true,
      ...(allowedHosts ? { allowedHosts } : {}),
      proxy: {
        '/api': {
          target: 'http://localhost:8080',
          changeOrigin: true,
          secure: false
        }
      }
    }
  };
});
