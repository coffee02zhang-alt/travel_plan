#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { basename, extname, resolve, relative, isAbsolute } from 'node:path';

let input;
try {
  input = JSON.parse(readFileSync(0, 'utf8'));
} catch {
  process.exit(0);
}

const filePath = input?.tool_input?.file_path;
if (!filePath) process.exit(0);

const projectDir = resolve(process.env.CLAUDE_PROJECT_DIR || process.cwd());
const target = resolve(filePath);
const rel = relative(projectDir, target);
if (rel.startsWith('..') || isAbsolute(rel)) process.exit(0);
if (
  ['content', 'docs', 'public', 'node_modules', 'dist', '.astro', '.git'].some(
    (dir) => rel === dir || rel.startsWith(`${dir}/`)
  )
) {
  process.exit(0);
}

const supported = new Set([
  '.astro',
  '.ts',
  '.tsx',
  '.mjs',
  '.js',
  '.css',
  '.json',
  '.yml',
  '.yaml',
]);
if (!supported.has(extname(target)) || basename(target) === 'package-lock.json') process.exit(0);
if (!existsSync(target) || !statSync(target).isFile()) process.exit(0);

const prettier = resolve(projectDir, 'node_modules/.bin/prettier');
if (!existsSync(prettier)) process.exit(0);

try {
  execFileSync(prettier, ['--write', '--ignore-unknown', '--log-level', 'warn', target], {
    cwd: projectDir,
    stdio: ['ignore', 'pipe', 'pipe'],
  });
} catch (error) {
  const detail = error.stderr?.toString().trim() || error.message;
  console.error(`Prettier 未能格式化 ${rel}：\n${detail}`);
  process.exit(2);
}
