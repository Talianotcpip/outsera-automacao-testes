// Configuração dos testes E2E (Cucumber.js + Chromium do Playwright).
export default {
  // FEATURE é definida por support/ver.ts para rodar uma feature só.
  paths: [process.env.FEATURE ?? 'features/**/*.feature'],
  import: ['support/world.ts', 'support/hooks.ts', 'steps/**/*.ts'],
  format: ['progress', 'html:reports/cucumber/relatorio.html', 'json:reports/cucumber/relatorio.json'],
};
