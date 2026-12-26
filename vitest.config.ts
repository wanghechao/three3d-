import { defineConfig, mergeConfig } from 'vitest/config'
import viteConfig from './vite.config.ts'

export default mergeConfig(
  viteConfig({ mode: 'test', command: 'serve' }),
  defineConfig({
    test: {
      environment: 'jsdom',
      pool: 'threads',
      include: ['tests/unit/**/*.spec.ts'],
      setupFiles: ['./tests/unit/setup.ts'],
      clearMocks: true,
      restoreMocks: true,
      coverage: {
        provider: 'v8',
        reporter: ['text', 'html', 'lcov'],
        reportsDirectory: './coverage',
        include: ['src/**/*.{ts,vue}'],
        exclude: ['src/main.ts', 'src/router/**', 'src/stores/**', 'src/types/**', 'src/**/*.d.ts'],
      },
    },
  }),
)
