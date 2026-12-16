import { defineConfig } from 'vite';
import vue from '@vitejs/plugin-vue';
import { VitePWA } from 'vite-plugin-pwa';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { cpus } from 'node:os';

function prepareWorkbox() {
  // 部分 Android proot 读不到 CPU 列表，Terser 默认创建 0 个线程，导致 SW 构建悬空。
  if (cpus().length) return;
  const fromPwa = createRequire(createRequire(import.meta.url).resolve('vite-plugin-pwa'));
  const workbox = fromPwa.resolve('workbox-build');
  const load = createRequire(workbox);
  const id = load.resolve('@rollup/plugin-terser');
  const terser = load(id);
  const entry = load.cache[id]!;
  // Workbox 7 的 generateSW 未暴露 maxWorkers。仅在它同步加载插件时替换工厂，随后立即还原。
  try {
    entry.exports = (options: object) => terser({ ...options, maxWorkers: 1 });
    load(workbox);
  } finally {
    entry.exports = terser;
  }
}

export default defineConfig(({ mode }) => ({
  base: mode === 'android' ? '/' : '/BesLedger/',
  resolve: {
    alias:
      mode === 'android'
        ? [
            {
              find: 'virtual:pwa-register/vue',
              replacement: fileURLToPath(new URL('./src/app/native-pwa.ts', import.meta.url)),
            },
          ]
        : [],
  },
  plugins: [
    vue(),
    ...(mode === 'android'
      ? []
      : [
          VitePWA({
            registerType: 'prompt',
            integration: { beforeBuildServiceWorker: prepareWorkbox },
            includeAssets: ['icon.svg', 'icon-180.png'],
            manifest: {
              name: 'Bes记账 · BesLedger',
              short_name: 'Bes记账',
              lang: 'zh-CN',
              description: '本地优先的个人记账本',
              theme_color: '#304765',
              background_color: '#f5f5f2',
              display: 'standalone',
              start_url: '.',
              scope: '.',
              icons: [
                { src: 'icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
                { src: 'icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
                { src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
              ],
            },
            workbox: {
              navigateFallback: '/BesLedger/index.html',
              globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2}'],
            },
          }),
        ]),
  ],
  build: {
    outDir: mode === 'android' ? 'dist-android' : 'dist',
    target: ['chrome111', 'firefox114', 'safari16.4'],
    sourcemap: false,
  },
}));
