import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse } from 'yaml';
import {
  attractionSchema,
  budgetSchema,
  checklistSchema,
  cityPageSchema,
  daySchema,
  foodSchema,
  guideSchema,
  sourcesFileSchema,
  tripSchema,
} from './schemas';
import { enumerateDates } from './dates';
import { summarizeBudget } from './budget';

type ParsedEntry = { file: string; data: Record<string, unknown> };

export type ValidationResult = { errors: string[]; warnings: string[] };

function readYamlFile(file: string): unknown {
  return parse(readFileSync(resolve(process.cwd(), file), 'utf8'));
}

function readFrontmatter(file: string): unknown {
  const raw = readFileSync(file, 'utf8');
  const match = /^---\r?\n([\s\S]*?)\r?\n---(?:\r?\n|$)/.exec(raw);
  if (!match) throw new Error('缺少 YAML 前置字段');
  return parse(match[1]);
}

function loadCollection(
  dir: string,
  schema: {
    safeParse: (data: unknown) => {
      success: boolean;
      data?: unknown;
      error?: { issues: Array<{ path: PropertyKey[]; message: string }> };
    };
  },
  errors: string[]
): ParsedEntry[] {
  const fullDir = resolve(process.cwd(), dir);
  if (!existsSync(fullDir)) {
    errors.push(`内容目录不存在：${dir}`);
    return [];
  }

  const entries: ParsedEntry[] = [];
  for (const name of readdirSync(fullDir)
    .filter((file) => file.endsWith('.md'))
    .sort()) {
    const file = `${dir}/${name}`;
    try {
      const data = readFrontmatter(resolve(process.cwd(), file));
      const parsed = schema.safeParse(data);
      if (!parsed.success) {
        for (const issue of parsed.error?.issues ?? []) {
          errors.push(`${file}：${issue.path.join('.') || '(根)'} — ${issue.message}`);
        }
        continue;
      }
      entries.push({ file, data: (parsed.data as Record<string, unknown>) ?? {} });
    } catch (error) {
      errors.push(`${file}：${error instanceof Error ? error.message : String(error)}`);
    }
  }
  return entries;
}

function checkRefs(label: string, ids: string[], known: Set<string>, errors: string[]) {
  for (const id of ids) {
    if (!known.has(id)) errors.push(`${label} 引用了不存在的来源：${id}`);
  }
}

function duplicateIds(ids: string[]): string[] {
  const seen = new Set<string>();
  const duplicates = new Set<string>();
  for (const id of ids) {
    if (seen.has(id)) duplicates.add(id);
    seen.add(id);
  }
  return [...duplicates];
}

export function validateContent(): ValidationResult {
  const errors: string[] = [];
  const warnings: string[] = [];

  let trip;
  let budget;
  let sources;
  let checklist;

  try {
    const result = tripSchema.safeParse(readYamlFile('content/trip.yaml'));
    if (!result.success) {
      for (const issue of result.error.issues)
        errors.push(`content/trip.yaml：${issue.path.join('.')} — ${issue.message}`);
    } else trip = result.data;
  } catch (error) {
    errors.push(`content/trip.yaml：${error instanceof Error ? error.message : String(error)}`);
  }

  try {
    const result = budgetSchema.safeParse(readYamlFile('content/budget.yaml'));
    if (!result.success) {
      for (const issue of result.error.issues)
        errors.push(`content/budget.yaml：${issue.path.join('.')} — ${issue.message}`);
    } else budget = result.data;
  } catch (error) {
    errors.push(`content/budget.yaml：${error instanceof Error ? error.message : String(error)}`);
  }

  try {
    const result = sourcesFileSchema.safeParse(readYamlFile('content/sources.yaml'));
    if (!result.success) {
      for (const issue of result.error.issues)
        errors.push(`content/sources.yaml：${issue.path.join('.')} — ${issue.message}`);
    } else sources = result.data.sources;
  } catch (error) {
    errors.push(`content/sources.yaml：${error instanceof Error ? error.message : String(error)}`);
  }

  try {
    const result = checklistSchema.safeParse(readYamlFile('content/checklist.yaml'));
    if (!result.success) {
      for (const issue of result.error.issues)
        errors.push(`content/checklist.yaml：${issue.path.join('.')} — ${issue.message}`);
    } else checklist = result.data;
  } catch (error) {
    errors.push(
      `content/checklist.yaml：${error instanceof Error ? error.message : String(error)}`
    );
  }

  const days = loadCollection('content/days', daySchema, errors);
  const cities = loadCollection('content/cities', cityPageSchema, errors);
  const attractions = loadCollection('content/attractions', attractionSchema, errors);
  const food = loadCollection('content/food', foodSchema, errors);
  const guides = loadCollection('content/guides', guideSchema, errors);

  for (const entry of [...attractions, ...food]) {
    const image = entry.data.image as { src?: string } | undefined;
    if (image?.src && !existsSync(resolve(process.cwd(), 'public', image.src.replace(/^\//, '')))) {
      errors.push(`${entry.file}：图片文件不存在 public${image.src}`);
    }
  }

  const sourceIds = new Set((sources ?? []).map((source) => source.id));
  if (sources) {
    for (const id of duplicateIds(sources.map((source) => source.id)))
      errors.push(`sources.yaml 有重复 id：${id}`);
    const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Shanghai' }).format(
      new Date()
    );
    for (const source of sources) {
      if (source.accessed > today) errors.push(`来源 ${source.id} 的访问日期在未来`);
    }
  }

  for (const entry of [...days, ...cities, ...attractions, ...food, ...guides]) {
    const refs = (entry.data.sources as string[] | undefined) ?? [];
    const status = entry.data.status as string | undefined;
    if (
      status !== 'unconfirmed' &&
      refs.length === 0 &&
      !entry.file.startsWith('content/guides/')
    ) {
      errors.push(`${entry.file}：非“未核实”内容没有来源`);
    }
    checkRefs(entry.file, refs, sourceIds, errors);
  }

  if (trip) {
    const expectedDates = enumerateDates(trip.startDate, trip.endDate);
    if (expectedDates.length !== 7)
      errors.push(`trip.yaml：行程应为 7 天，当前为 ${expectedDates.length} 天`);
    if (days.length !== expectedDates.length) {
      errors.push(`days/：应有 ${expectedDates.length} 个日期文件，实际 ${days.length} 个`);
    }
    const sorted = [...days].sort((a, b) => Number(a.data.day) - Number(b.data.day));
    sorted.forEach((entry, index) => {
      const expected = expectedDates[index];
      if (entry.data.day !== index + 1) errors.push(`${entry.file}：day 应为 ${index + 1}`);
      if (entry.data.date !== expected)
        errors.push(`${entry.file}：日期应为 ${expected}，实际为 ${String(entry.data.date)}`);
      if (!trip.route.includes(entry.data.city as never))
        errors.push(`${entry.file}：城市不在 trip.route 中`);
      const refs = (entry.data.sources as string[]).filter((id) => sourceIds.has(id));
      if (refs.length === 0) errors.push(`${entry.file}：没有有效来源`);
    });

    checkCities(cities, trip.route, errors);
    checkAttractionRefs(days, attractions, errors);
  }

  if (budget) {
    const summary = summarizeBudget(budget);
    if (budget.capPerPerson !== (trip?.budgetPerPerson ?? budget.capPerPerson)) {
      errors.push(`budget.yaml：capPerPerson 与 trip.yaml 的 budgetPerPerson 不一致`);
    }
    if (summary.plannedCosts > summary.cap) {
      errors.push(`预算超支：计划支出 ${summary.plannedCosts} 元，上限 ${summary.cap} 元`);
    }
    if (summary.buffer > summary.remaining) {
      errors.push(`机动金 ${summary.buffer} 元超过可用余额 ${summary.remaining} 元`);
    }
    if (summary.byDay.reduce((total, item) => total + item.amount, 0) !== summary.plannedCosts) {
      errors.push('按天汇总的支出与计划支出总额不一致');
    }
    for (const item of budget.items) {
      checkRefs(`budget.yaml 的 ${item.id}`, item.sources ?? [], sourceIds, errors);
    }
    for (const id of duplicateIds(budget.items.map((item) => item.id)))
      errors.push(`budget.yaml 有重复 id：${id}`);
    for (const item of budget.items.filter((item) => item.kind === 'cost')) {
      if (!item.day) errors.push(`预算条目 ${item.id} 是实际支出，但没有归到某一天`);
    }
    if (summary.totalWithOptional > summary.cap) {
      warnings.push(
        `可选加项全部加上会达到 ${summary.totalWithOptional} 元，超过上限 ${summary.cap} 元`
      );
    }
  }

  if (checklist) {
    const ids = checklist.groups.flatMap((group) => group.items.map((item) => item.id));
    for (const id of duplicateIds(ids)) errors.push(`checklist.yaml 有重复条目 id：${id}`);
    if (ids.length === 0) errors.push('checklist.yaml 没有清单项');
  }

  return { errors, warnings };
}

function checkCities(cities: ParsedEntry[], route: string[], errors: string[]) {
  const present = new Set(
    cities.map((city) => city.file.replace('content/cities/', '').replace('.md', ''))
  );
  for (const slug of route) {
    if (!present.has(slug)) errors.push(`缺少城市页：content/cities/${slug}.md`);
  }
}

function checkAttractionRefs(days: ParsedEntry[], attractions: ParsedEntry[], errors: string[]) {
  const slugs = new Set(
    attractions.map((item) => item.file.replace('content/attractions/', '').replace('.md', ''))
  );
  for (const day of days) {
    const schedule = (day.data.schedule as Array<{ attraction?: string }> | undefined) ?? [];
    for (const item of schedule) {
      if (item.attraction && !slugs.has(item.attraction)) {
        errors.push(`${day.file} 引用了不存在的景点：${item.attraction}`);
      }
    }
  }
}
