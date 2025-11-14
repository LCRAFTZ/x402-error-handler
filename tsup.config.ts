import { defineConfig } from 'tsup';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm'],
  target: 'es2020',
  platform: 'neutral',
  dts: true,
  sourcemap: true,
  clean: true,
  minify: true,
  treeshake: true,
  splitting: false,
  bundle: true,
  external: [],
  esbuildOptions: (options) => {
    options.pure = ['console.log', 'console.warn', 'console.error'];
    options.drop = ['console'];
  },
});