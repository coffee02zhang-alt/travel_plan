import type { LabelStatus } from './schemas';

export const statusMeta: Record<LabelStatus, { label: string; tone: string }> = {
  confirmed: { label: '已核实', tone: 'confirmed' },
  reference: { label: '需复查', tone: 'reference' },
  estimate: { label: '估算', tone: 'reference' },
  unconfirmed: { label: '未核实', tone: 'unconfirmed' },
};

export const decisionMeta = {
  included: { label: '这次去', tone: 'included' },
  optional: { label: '可选', tone: 'optional' },
  skipped: { label: '这次不去', tone: 'skipped' },
} as const;

export const walkingMeta = {
  low: '步行少',
  moderate: '适量步行',
  high: '步行较多',
} as const;
