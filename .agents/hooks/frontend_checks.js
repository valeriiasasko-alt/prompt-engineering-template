#!/usr/bin/env node

const path = require('node:path');
const { spawnSync } = require('node:child_process');

const workspaceRoot = path.resolve(__dirname, '../..');
const frontendRoot = path.join(workspaceRoot, 'frontend');
const commands = [
  ['npm', ['run', 'format:check']],
  ['npm', ['test']],
  ['npm', ['run', 'lint']],
  ['npm', ['run', 'build']],
];

function collectFilePaths(value, paths = []) {
  if (!value || typeof value !== 'object') return paths;
  for (const [key, nested] of Object.entries(value)) {
    if (typeof nested === 'string' && /(file|path|uri|target)/i.test(key)) paths.push(nested);
    else if (typeof nested === 'string') {
      for (const match of nested.matchAll(/^\*\*\* (?:Add|Update|Delete) File: (.+)$/gm)) {
        paths.push(match[1]);
      }
    } else if (nested && typeof nested === 'object') collectFilePaths(nested, paths);
  }
  return paths;
}

function isFrontendChange(filePaths) {
  return filePaths.some((filePath) => {
    const normalized = filePath.replaceAll('\\', '/').toLowerCase().replace(/^\.\//, '');
    return normalized.startsWith('frontend/') || normalized.includes('/frontend/');
  });
}

function runCommand(command, args) {
  const options = { cwd: frontendRoot, encoding: 'utf8' };
  if (process.platform !== 'win32') return spawnSync(command, args, options);

  const commandLine = [command, ...args].join(' ');
  return spawnSync(process.env.ComSpec || 'cmd.exe', ['/d', '/s', '/c', commandLine], options);
}

function main() {
  let payload = {};
  try {
    payload = JSON.parse(require('node:fs').readFileSync(0, 'utf8'));
  } catch {}

  if (!isFrontendChange(collectFilePaths(payload))) {
    process.stdout.write('{}\n');
    return;
  }

  const failures = [];
  for (const [command, args] of commands) {
    const result = runCommand(command, args);
    if (result.stdout) process.stderr.write(result.stdout);
    if (result.stderr) process.stderr.write(result.stderr);
    if (result.error || result.status !== 0) failures.push(`${command} ${args.join(' ')}`);
  }

  if (failures.length) {
    process.stdout.write(`${JSON.stringify({ systemMessage: `Frontend checks failed: ${failures.join(', ')}` })}\n`);
    process.exitCode = 1;
    return;
  }
  process.stdout.write(
    `${JSON.stringify({ systemMessage: 'Frontend formatting, tests, lint, and build passed.' })}\n`,
  );
}

main();
