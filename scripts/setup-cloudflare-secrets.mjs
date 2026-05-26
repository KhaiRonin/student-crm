import { readFileSync, existsSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const varsPath = path.join(root, 'worker', '.dev.vars');

if (!existsSync(varsPath)) {
  console.error('Missing worker/.dev.vars — copy from worker/.dev.vars.example and fill in values.');
  process.exit(1);
}

const secrets = ['SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'SUPABASE_ANON_KEY'];
const vars = Object.fromEntries(
  readFileSync(varsPath, 'utf8')
    .split('\n')
    .filter((line) => line.trim() && !line.startsWith('#'))
    .map((line) => {
      const index = line.indexOf('=');
      return [line.slice(0, index).trim(), line.slice(index + 1).trim()];
    }),
);

for (const name of secrets) {
  const value = vars[name];
  if (!value || value.includes('your-')) {
    console.error(`Missing or placeholder value for ${name} in worker/.dev.vars`);
    process.exit(1);
  }

  console.log(`Setting secret ${name}...`);
  const result = spawnSync('npx', ['wrangler', 'secret', 'put', name, '--config', 'worker/wrangler.jsonc'], {
    input: value,
    cwd: root,
    stdio: ['pipe', 'inherit', 'inherit'],
    shell: true,
  });

  if (result.status !== 0) {
    process.exit(result.status ?? 1);
  }
}

console.log('Cloudflare Worker secrets configured.');
