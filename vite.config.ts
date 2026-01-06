import { defineConfig } from 'vite';
import { resolve } from 'path';
import { copyFileSync } from 'fs';

export default defineConfig({
    base: './',
    build: {
        outDir: 'dist',
        emptyOutDir: true,
        rollupOptions: {
            input: {
                background: resolve(__dirname, 'src/background.ts'),
                popup: resolve(__dirname, 'src/popup/popup.html'),
            },
            output: {
                entryFileNames: '[name].js',
                chunkFileNames: '[name].js',
                assetFileNames: '[name].[ext]',
            },
        },
    },
    publicDir: 'public',
    plugins: [
        {
            name: 'copy-manifest',
            writeBundle() {
                copyFileSync(
                    resolve(__dirname, 'manifest.json'),
                    resolve(__dirname, 'dist/manifest.json')
                );
            },
        },
    ],
});
