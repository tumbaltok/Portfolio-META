import { cpSync, existsSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';
import { defineConfig, type Plugin } from 'vite';

/**
 * Copies the root `images/` directory into `dist/images/` during production builds
 * so all static asset paths remain identical across local root, dev, and Vercel `dist/`.
 */
function copyRootImagesPlugin(): Plugin {
  return {
    name: 'copy-root-images',
    writeBundle(options) {
      const outDir = options.dir ? resolve(options.dir) : resolve(__dirname, 'dist');
      const srcImages = resolve(__dirname, 'images');
      const destImages = resolve(outDir, 'images');

      if (existsSync(srcImages)) {
        mkdirSync(destImages, { recursive: true });
        cpSync(srcImages, destImages, { recursive: true });
      }
    },
  };
}

export default defineConfig({
  publicDir: false,
  plugins: [copyRootImagesPlugin()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    sourcemap: false,
    chunkSizeWarningLimit: 700,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three')) {
            return 'three-vendor';
          }
          return undefined;
        },
      },
    },
  },
});
