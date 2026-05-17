import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    setupFiles: ['./tests/setup.js'],
    include: ['tests/**/*.test.js'],
    fileParallel: false,
    pool: 'forks',
    poolOptions: { forks: { singleFork: true } },
    testTimeout: 20000,
    hookTimeout: 30000,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'html'],
      include: [
        'services/**',
        'repositories/**',
        'controllers/**',
        'routes/**',
        'utils/**',
        'db/**',
        'schemas/**',
      ],
      exclude: [
        'server.js',
        'app.js',
        'config/**',
        'constants/**',
        'src/scripts/**',
        'src/transforms/**',
        'drizzle/**',
        'tests/**',
        'node_modules/**',
      ],
      thresholds: {
        lines: 70,
        functions: 70,
        branches: 70,
        statements: 70,
      },
    },
  },
});
