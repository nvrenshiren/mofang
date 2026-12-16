import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
    globals: false,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: ['src/**/*.{ts,tsx}'],
      exclude: [
        'src/**/*.test.ts',
        'src/main.tsx',          // 装配入口, 全是 wiring, 集成测试覆盖
        'src/types.ts',         // 纯类型导出
        'src/**/types.ts',
      ],
      thresholds: {
        lines: 50,
        functions: 70,
        branches: 65,
        statements: 50,
      },
    },
  },
})
