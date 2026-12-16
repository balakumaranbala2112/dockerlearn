import path from 'node:path';
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import mdx from '@mdx-js/rollup';

function mdxWithRawSupport(): Plugin {
  const base = mdx({ providerImportSource: '@mdx-js/react' });
  const baseTransform = base.transform;
  const baseConfig = base.config;
  return {
    name: '@mdx-js/rollup-with-raw',
    enforce: 'pre',
    config(config, env) {
      if (typeof baseConfig === 'function') {
        (baseConfig as (c: unknown, e: unknown) => void)(config, env);
      }
    },
    async transform(value, id) {
      if (id.includes('?raw')) return undefined;
      if (typeof baseTransform === 'function') {
        return (baseTransform as (v: string, i: string) => Promise<undefined>)(value, id);
      }
      return undefined;
    },
  };
}

export default defineConfig({
  plugins: [mdxWithRawSupport(), react(), tailwindcss()],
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
              name: 'shiki-vendor',
              test: /node_modules[\\/]shiki/,
              priority: 22,
            },
            {
              name: 'motion-vendor',
              test: /node_modules[\\/](framer-motion|lenis)/,
              priority: 20,
            },
            {
              name: 'three-vendor',
              test: /node_modules[\\/](three|@react-three|camera-controls|three-stdlib|maath|troika)/,
              priority: 25,
            },
          ],
        },
      },
    },
  },
});
