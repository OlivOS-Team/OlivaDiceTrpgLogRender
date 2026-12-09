import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import legacy from '@vitejs/plugin-legacy'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig(({ mode }) => {
  const isSingle = mode === 'single'

  return {
    plugins: [
      react(),
      // 单文件产物面向现代浏览器，不做 legacy 双 bundle（无法内联多套 polyfill）。
      ...(isSingle
        ? [viteSingleFile()]
        : [
            legacy({
              targets: ['Chrome >= 64', 'iOS >= 12', 'Safari >= 12', 'Firefox >= 60', 'not IE 11'],
              renderLegacyChunks: true,
            }),
          ]),
    ],
    build: {
      // plugin-legacy 会自行设置现代/legacy 两套 target；单文件产物单独指定。
      ...(isSingle ? { target: 'es2017' as const } : {}),
      // 导航 logo 约 4.3KB，内联后单文件产物不依赖外部资源。
      assetsInlineLimit: 8192,
      outDir: isSingle ? 'dist-single' : 'dist',
      emptyOutDir: true,
    },
  }
})
