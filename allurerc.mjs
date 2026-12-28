// Relatório Allure, gerado a partir dos resultados da API e do E2E.
// Desliga o Google Analytics do relatório. O tema classic respeita essa opção; o padrão (awesome) não.
process.env.ALLURE_NO_ANALYTICS = 'true';

export default {
  name: 'Outsera - Automação de Testes',
  resultsDir: 'reports/allure-results',
  output: 'reports/allure-report',
  host: '127.0.0.1', // npm run allure: só esta máquina acessa
  plugins: { classic: { options: { reportLanguage: 'pt' } } },
};
