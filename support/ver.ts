// Roda uma única feature gravando o replay de todos os cenários: npm run ver:login / npm run ver:checkout.
// As variáveis são definidas aqui, e não no package.json, para funcionar igual no Windows, Linux e macOS.
import { spawnSync } from 'node:child_process';

const { status } = spawnSync(process.execPath, ['node_modules/@cucumber/cucumber/bin/cucumber.js'], {
  stdio: 'inherit',
  env: { ...process.env, TRACE: '1', FEATURE: `features/${process.argv[2]}.feature` },
});
process.exitCode = status ?? 1;
