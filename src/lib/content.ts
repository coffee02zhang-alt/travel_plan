import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { parse } from 'yaml';
import {
  budgetSchema,
  checklistSchema,
  sourcesFileSchema,
  tripSchema,
  type Budget,
  type Checklist,
  type Source,
  type Trip,
} from './schemas';

function loadYaml(file: string): unknown {
  const path = resolve(process.cwd(), file);
  let raw: string;
  try {
    raw = readFileSync(path, 'utf8');
  } catch {
    throw new Error(`无法读取内容文件：${file}`);
  }
  return parse(raw);
}

let tripCache: Trip | undefined;
let budgetCache: Budget | undefined;
let sourcesCache: Source[] | undefined;
let checklistCache: Checklist | undefined;

const cacheEnabled = import.meta.env.PROD;

export function getTrip(): Trip {
  if (!cacheEnabled || !tripCache) tripCache = tripSchema.parse(loadYaml('content/trip.yaml'));
  return tripCache;
}

export function getBudget(): Budget {
  if (!cacheEnabled || !budgetCache)
    budgetCache = budgetSchema.parse(loadYaml('content/budget.yaml'));
  return budgetCache;
}

export function getSources(): Source[] {
  if (!cacheEnabled || !sourcesCache) {
    sourcesCache = sourcesFileSchema.parse(loadYaml('content/sources.yaml')).sources;
  }
  return sourcesCache;
}

export function getSourceMap(): Map<string, Source> {
  return new Map(getSources().map((source) => [source.id, source]));
}

export function getChecklist(): Checklist {
  if (!cacheEnabled || !checklistCache) {
    checklistCache = checklistSchema.parse(loadYaml('content/checklist.yaml'));
  }
  return checklistCache;
}

export function latestAccessed(sourceIds: string[]): string | undefined {
  const map = getSourceMap();
  const dates = sourceIds
    .map((id) => map.get(id)?.accessed)
    .filter((date): date is string => Boolean(date))
    .sort();
  return dates.at(-1);
}
