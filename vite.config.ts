import { defineConfig } from 'vite';

// Served from https://wei-anne.github.io/flower-shop/ on GitHub Pages.
// The dev server stays at / so local tools and tests keep working.
export default defineConfig(({ command, isPreview }) => ({
  base: command === 'build' || isPreview ? '/flower-shop/' : '/',
}));
