import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
const files = [
  ...new Set(
    execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], {
      encoding: 'utf8',
    })
      .split('\0')
      .filter(Boolean),
  ),
];
const configuredSecrets = [
  'ANTHROPIC_API_KEY',
  'UPSTASH_REDIS_REST_TOKEN',
  'PRIVILEGED_ACCESS_CODE',
]
  .map((key) => process.env[key])
  .filter(Boolean);
if (existsSync('.env.local'))
  for (const line of readFileSync('.env.local', 'utf8').split('\n')) {
    const split = line.indexOf('=');
    if (
      ['ANTHROPIC_API_KEY', 'UPSTASH_REDIS_REST_TOKEN', 'PRIVILEGED_ACCESS_CODE'].includes(
        line.slice(0, split),
      )
    ) {
      const value = line.slice(split + 1).replace(/^['"]|['"]$/g, '');
      if (value.length > 8) configuredSecrets.push(value);
    }
  }
const patterns = [
  /sk-ant-[A-Za-z0-9_-]{20,}/,
  /github_pat_[A-Za-z0-9_]{30,}/,
  /gh[pousr]_[A-Za-z0-9]{30,}/,
  /-----BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY-----/,
  /AKIA[A-Z0-9]{16}/,
];
const violations = [];
const browserFiles = existsSync('dist/resortos/browser')
  ? readdirSync('dist/resortos/browser', { recursive: true })
      .filter((file) => /\.(js|css|html|json)$/.test(file))
      .map((file) => 'dist/resortos/browser/' + file)
  : [];
for (const file of [...files, ...browserFiles]) {
  if (!existsSync(file) || /\.(png|jpg|jpeg|webp|woff2)$/.test(file)) continue;
  if (/(^|\/)\.env(\.|$)/.test(file) && !file.endsWith('.env.example'))
    violations.push(file + ': environment file');
  const text = readFileSync(file, 'utf8');
  for (const pattern of patterns)
    if (pattern.test(text)) violations.push(file + ': possible credential');
  if (configuredSecrets.some((secret) => text.includes(secret)))
    violations.push(file + ': configured secret found');
}
const history = execFileSync('git', ['log', '--all', '--format=', '-p'], {
  encoding: 'utf8',
  maxBuffer: 32 * 1024 * 1024,
});
if (patterns.some((pattern) => pattern.test(history)))
  violations.push('Git history: possible credential');
if (configuredSecrets.some((secret) => history.includes(secret)))
  violations.push('Git history: configured secret found');
if (violations.length) {
  console.error(violations.join('\n'));
  process.exit(1);
}
console.log(
  `Security scan passed: ${files.length} source files, ${browserFiles.length} browser artifacts, and Git history checked.`,
);
