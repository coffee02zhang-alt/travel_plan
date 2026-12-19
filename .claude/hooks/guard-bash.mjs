#!/usr/bin/env node
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

let input;
try {
  input = JSON.parse(readFileSync(0, 'utf8'));
} catch {
  process.exit(0);
}

const command = input?.tool_input?.command;
if (typeof command !== 'string') process.exit(0);

const projectDir = process.env.CLAUDE_PROJECT_DIR || process.cwd();
let branch = '';
try {
  branch = execFileSync('git', ['-C', projectDir, 'branch', '--show-current'], {
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'ignore'],
  }).trim();
} catch {
  // 没有 git 信息时只做命令文本检查
}

function stripHeredocs(text) {
  const kept = [];
  let delimiter = null;
  for (const line of text.split('\n')) {
    if (delimiter) {
      if (line.trim() === delimiter) delimiter = null;
      continue;
    }
    const match = /<<-?\s*['"]?([A-Za-z_][A-Za-z0-9_]*)['"]?/.exec(line);
    kept.push(line);
    if (match) delimiter = match[1];
  }
  return kept.join('\n');
}

const segments = stripHeredocs(command)
  .split(/\n|;|&&|\|\|/)
  .map((part) =>
    part
      .trim()
      .replace(/^(?:then|do|else|time|sudo|command)\s+/, '')
      .replace(/^(?:[A-Z_][A-Z0-9_]*=\S+\s+)+/, '')
  )
  .filter(Boolean);

function block(reason) {
  console.error(
    `已阻止该操作：${reason}\n这类操作需要用户明确确认后由用户执行；请先说明并等待确认。`
  );
  process.exit(2);
}

for (const segment of segments) {
  if (/^git\s+push\b/.test(segment)) {
    const args = segment.replace(/^git\s+push\b/, '');
    if (
      /(?:^|\s)(?:-f|--force|--force-with-lease|--force-if-includes|--mirror|--follow-tags)(?:\s|$)/.test(
        args
      )
    ) {
      block('禁止强制推送或用 --follow-tags 推送。');
    }
    if (branch === 'main' || branch === 'master') {
      block(`当前在 ${branch} 上，不允许直接推送主分支。`);
    }
    if (/(?:^|\s|:)(?:main|master)(?:\s|$|:)/.test(args)) {
      block('禁止直接推送到 main/master。');
    }
    if (/(?:^|\s)(?:--tags|refs\/tags\/|v\d)/.test(args)) {
      block('推送版本标签会触发线上部署。');
    }
  }

  if (/^gh\s+pr\s+merge\b/.test(segment)) {
    block('PR 合并必须由用户在 GitHub 上完成。');
  }
  if (/^gh\s+(?:workflow\s+run|run\s+rerun)\b/.test(segment)) {
    block('触发或重跑部署工作流必须由用户完成。');
  }
  if (/^(?:npm\s+run\s+deploy|astro\s+deploy|wrangler\s+deploy|vercel\s+--prod)\b/.test(segment)) {
    block('部署命令必须由用户明确确认后执行。');
  }
}

process.exit(0);
