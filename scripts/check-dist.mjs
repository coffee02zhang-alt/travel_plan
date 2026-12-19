import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';
import { parse } from 'yaml';

const root = resolve('dist');
function inferBase() {
  if (process.env.BASE_PATH) return process.env.BASE_PATH.replace(/\/?$/, '/');
  const html = readFileSync(join(root, 'index.html'), 'utf8');
  const match = /(?:href|src)="([^"]*?)_astro\//.exec(html);
  return match ? match[1] : '/';
}

const base = inferBase();
const trip = parse(readFileSync('content/trip.yaml', 'utf8'));
const expectedRobots = trip.indexable ? 'index,follow' : 'noindex,nofollow';
const errors = [];
const warnings = [];

if (!existsSync(root)) {
  console.error('找不到 dist/，请先运行 npm run build。');
  process.exit(1);
}

function walk(dir) {
  const files = [];
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (statSync(full).isDirectory()) files.push(...walk(full));
    else files.push(full);
  }
  return files;
}

const files = walk(root);
const htmlFiles = files.filter((file) => file.endsWith('.html'));
const titles = new Map();
const descriptions = new Map();
let linksChecked = 0;

function routeFor(file) {
  const rel = relative(root, file).replaceAll('\\', '/');
  if (rel === 'index.html') return '/';
  if (rel.endsWith('/index.html')) return `/${rel.slice(0, -'index.html'.length)}`;
  return `/${rel}`;
}

function targetExists(urlPath) {
  let clean = decodeURIComponent(urlPath.split('#')[0].split('?')[0]);
  if (base !== '/') {
    if (!clean.startsWith(base)) return false;
    clean = `/${clean.slice(base.length)}`;
  }
  const rel = clean.replace(/^\/+/, '');
  const candidates = clean.endsWith('/')
    ? [join(root, rel, 'index.html')]
    : [join(root, rel), join(root, rel, 'index.html')];
  return candidates.some((candidate) => existsSync(candidate));
}

function decodeEntities(value) {
  return value
    .replaceAll('&amp;', '&')
    .replaceAll('&quot;', '"')
    .replaceAll('&#39;', "'")
    .replaceAll('&lt;', '<')
    .replaceAll('&gt;', '>');
}

for (const file of htmlFiles) {
  const html = readFileSync(file, 'utf8');
  const route = routeFor(file);

  if (!/<html[^>]+lang="zh-CN"/.test(html)) errors.push(`${route}：缺少 lang="zh-CN"`);
  if (!/<meta name="viewport"/.test(html)) errors.push(`${route}：缺少 viewport`);
  if (!/<meta name="description" content="[^"]+"/.test(html)) errors.push(`${route}：描述为空`);

  const title = /<title>([^<]+)<\/title>/.exec(html)?.[1]?.trim();
  if (!title) errors.push(`${route}：缺少 title`);
  else {
    if (titles.has(title))
      warnings.push(`标题重复：${route} 与 ${titles.get(title)} 都是「${title}」`);
    titles.set(title, route);
  }

  const description = /<meta name="description" content="([^"]+)"/.exec(html)?.[1];
  if (description) {
    if (descriptions.has(description)) {
      warnings.push(`描述重复：${route} 与 ${descriptions.get(description)}`);
    }
    descriptions.set(description, route);
  }

  const h1Count = (html.match(/<h1[\s>]/g) ?? []).length;
  if (h1Count !== 1) errors.push(`${route}：h1 数量为 ${h1Count}`);
  const robots = route === '/404.html' ? 'noindex,nofollow' : expectedRobots;
  if (!html.includes(`<meta name="robots" content="${robots}"`)) {
    errors.push(`${route}：robots 应为 ${robots}`);
  }

  const attrs = [...html.matchAll(/(?:href|src)="([^"]+)"/g)].map((match) =>
    decodeEntities(match[1])
  );
  for (const value of attrs) {
    if (!value.startsWith('/') || value.startsWith('//')) continue;
    linksChecked += 1;
    if (!targetExists(value)) errors.push(`${route}：链接或资源不存在 ${value}`);
  }
}

for (const warning of warnings) console.warn(`警告：${warning}`);
for (const error of errors) console.error(`错误：${error}`);

if (errors.length > 0) {
  console.error(`\n构建产物检查失败：${errors.length} 个错误。`);
  process.exit(1);
}

console.log(
  `构建产物检查通过：${htmlFiles.length} 个页面，${linksChecked} 个站内链接和资源，标题、描述、h1 和 robots 正常。`
);
