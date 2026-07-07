import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const isWin = process.platform === 'win32';

function run(scriptName) {
  if (isWin) {
    const ps1 = path.join(root, 'scripts', `${scriptName}.ps1`);
    return spawnSync(
      'powershell',
      ['-ExecutionPolicy', 'Bypass', '-File', ps1],
      { stdio: 'inherit', cwd: root },
    );
  }

  const sh = path.join(root, 'scripts', `${scriptName}.sh`);
  return spawnSync('bash', [sh], { stdio: 'inherit', cwd: root });
}

const result = run('ensure-spd');
process.exit(result.status ?? 1);
