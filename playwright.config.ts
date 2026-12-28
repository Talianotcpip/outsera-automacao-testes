import { defineConfig } from '@playwright/test';
import { BASE_URL } from './support/config.ts';

// Configuração apenas dos testes de API (os testes E2E usam Cucumber.js).
export default defineConfig({
  testDir: 'tests/api',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  outputDir: 'reports/api-resultados',
  reporter: [
    ['list'],
    ['html', { outputFolder: 'reports/api', open: 'never' }],
    ['json', { outputFile: 'reports/api.json' }], // lido por scripts/resumo-ci.ts
  ],
  use: {
    baseURL: BASE_URL,
  },
  // Liga a loja antes dos testes e desliga no fim (mesma função usada pelo E2E).
  globalSetup: './support/loja.ts',
});
