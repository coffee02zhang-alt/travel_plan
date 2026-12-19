#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { resolve, relative, isAbsolute } from 'node:path';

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
const insideProject =
  !relative(projectDir, target).startsWith('..') && !isAbsolute(relative(projectDir, target));
if (!insideProject) process.exit(0);

let branch = '';
try {
  branch = execFileSync('git', ['-C', projectDir, 'branch', '--show-current'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }).trim();
} catch {
  process.exit(0);
}

if (branch === 'main' || branch === 'master') {
  console.error(
    `已阻止在 ${branch} 上直接修改项目文件。请先从 main 开功能分支（git switch -c <type>/<name>），再编辑。`
  );
  process.exit(2);
}
