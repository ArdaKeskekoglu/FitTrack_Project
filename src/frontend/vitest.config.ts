import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';
import react from '@vitejs/plugin-react';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const nodeModulesDir = path.resolve(__dirname, 'node_modules');
const repoRootDir = path.resolve(__dirname, '../..');

export default defineConfig({
  plugins: [react()],
  resolve: {
    dedupe: ['react', 'react-dom'],
    alias: {
      '@': path.resolve(__dirname, 'src'),
      react: path.resolve(nodeModulesDir, 'react'),
      'react-dom': path.resolve(nodeModulesDir, 'react-dom'),
      '@testing-library/react': path.resolve(nodeModulesDir, '@testing-library/react'),
      '@testing-library/jest-dom': path.resolve(nodeModulesDir, '@testing-library/jest-dom'),
      '@testing-library/user-event': path.resolve(nodeModulesDir, '@testing-library/user-event'),
      vitest: path.resolve(nodeModulesDir, 'vitest'),
    },
  },
  server: {
    fs: {
      allow: [repoRootDir],
    },
  },
  test: {
    dir: path.resolve(repoRootDir, 'tests/frontend'),
    environment: 'jsdom',
    globals: true,
    setupFiles: [path.resolve(repoRootDir, 'tests/frontend/setup.ts')],
    include: ['**/*.test.{ts,tsx}'],
    css: false,
  },
});
