import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    // Rules tests hit a single emulator instance — run them serially so
    // clearFirestore() in one file can't wipe another file's seed data.
    include: ['tests/**/*.test.ts', 'src/**/*.test.ts'],
    // matchingAlgorithm.test.ts is a legacy console-script (runAlgorithmTests(),
    // no it()/expect()) — not a vitest suite. Excluded so the runner stays green;
    // port it to vitest assertions if it should run in CI.
    exclude: ['src/lib/matchingAlgorithm.test.ts', '**/node_modules/**'],
    fileParallelism: false,
    testTimeout: 20000,
    hookTimeout: 20000,
  },
});
