// Configuração dos testes E2E (Cucumber.js + Chromium do Playwright).
export default {
  paths: ['features/**/*.feature'],
  import: ['support/world.ts', 'support/hooks.ts', 'steps/**/*.ts'],
  format: ['progress', 'html:reports/cucumber/relatorio.html', 'json:reports/cucumber/relatorio.json'],
};
