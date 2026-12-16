import path from 'node:path';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import mdx from '@mdx-js/rollup';

export default defineConfig({
  plugins: [
    {
      enforce: 'pre',
      ...mdx({
        providerImportSource: '@mdx-js/react',
      }),
    },
    react(),
    tailwindcss(),
  ],
  resolve: {
    alias: {
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            {
              name: 'react-vendor',
              test: /node_modules[\\/](react|react-dom|react-router-dom|zustand)/,
              priority: 30,
            },
            {
              name: 'xyflow-vendor',
              test: /node_modules[\\/]@xyflow/,
              priority: 25,
            },
            {
              name: 'shiki-vendor',
              test: /node_modules[\\/]shiki/,
              priority: 22,
            },
            {
              name: 'motion-vendor',
              test: /node_modules[\\/]framer-motion/,
              priority: 20,
            },
          ],
        },
      },
    },
  },
});
