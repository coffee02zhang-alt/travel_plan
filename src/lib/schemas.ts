import { z } from 'zod';

export const citySlugs = ['taian', 'weihai', 'dalian'] as const;
export const citySchema = z.enum(citySlugs);

export const statusSchema = z.enum(['confirmed', 'reference', 'unconfirmed']);
export const priceStatusSchema = z.enum(['confirmed', 'reference', 'estimate', 'unconfirmed']);
export const severitySchema = z.enum(['warning', 'note']);

const dateString = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, '日期必须是 YYYY-MM-DD');

export const sourceSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  publisher: z.string().min(1),
  url: z.url(),
  published: dateString.optional(),
  accessed: dateString,
  kind: z.enum(['official', 'media', 'reference']),
  note: z.string().optional(),
});

export const sourcesFileSchema = z.object({
  sources: z.array(sourceSchema).min(1),
});

export const tripSchema = z.object({
  title: z.string().min(1),
  shortTitle: z.string().min(1),
  startDate: dateString,
  endDate: dateString,
  travellers: z.number().int().min(2),
  nights: z.object({
    hotel: z.number().int().nonnegative(),
    ship: z.number().int().nonnegative(),
  }),
  budgetPerPerson: z.number().int().positive(),
  currency: z.string().min(1),
  verifiedOn: dateString,
  indexable: z.boolean(),
  description: z.string().min(1),
  intro: z.string().min(1),
  route: z.array(citySchema).min(1),
  risks: z
    .array(
      z.object({
        title: z.string().min(1),
        severity: severitySchema,
        body: z.string().min(1),
        link: z.string().startsWith('/'),
      })
    )
    .min(1),
});

export const budgetItemSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  category: z.string().min(1),
  amount: z.number().int().positive(),
  day: z.number().int().min(1).max(7).nullable().optional(),
  kind: z.enum(['cost', 'buffer', 'optional']),
  status: priceStatusSchema,
  note: z.string().optional(),
  sources: z.array(z.string()).default([]),
});

export const budgetSchema = z.object({
  capPerPerson: z.number().int().positive(),
  items: z.array(budgetItemSchema).min(1),
});

export const checklistSchema = z.object({
  title: z.string().min(1),
  summary: z.string().min(1),
  groups: z
    .array(
      z.object({
        id: z.string().min(1),
        title: z.string().min(1),
        summary: z.string().optional(),
        items: z
          .array(
            z.object({
              id: z.string().min(1),
              text: z.string().min(1),
              detail: z.string().optional(),
            })
          )
          .min(1),
      })
    )
    .min(1),
});

const imageSchema = z.object({
  src: z.string().startsWith('/images/'),
  alt: z.string().min(1),
  credit: z.string().min(1),
  license: z.string().min(1),
  sourceUrl: z.url().optional(),
});

const baseContent = {
  status: statusSchema,
  sources: z.array(z.string()).default([]),
  order: z.number().int().default(99),
};

export const daySchema = z.object({
  day: z.number().int().min(1).max(7),
  date: dateString,
  city: citySchema,
  title: z.string().min(1),
  summary: z.string().min(1),
  status: statusSchema,
  walking: z.object({
    estimate: z.string().min(1),
    level: z.enum(['low', 'moderate', 'high']),
  }),
  schedule: z
    .array(
      z.object({
        time: z.string().min(1),
        title: z.string().min(1),
        detail: z.string().min(1),
        transport: z.string().optional(),
        place: z.string().optional(),
        booking: z.boolean().optional(),
        attraction: z.string().optional(),
      })
    )
    .min(1),
  planB: z.array(z.object({ when: z.string().min(1), action: z.string().min(1) })).min(1),
  prepare: z.array(z.string().min(1)).min(1),
  recommendation: z.string().min(1),
  sources: z.array(z.string()).min(1),
});

export const attractionSchema = z.object({
  name: z.string().min(1),
  city: citySchema,
  decision: z.enum(['included', 'optional', 'skipped']),
  summary: z.string().min(1),
  duration: z.string().min(1),
  walking: z.string().min(1),
  cost: z.string().min(1),
  winter: z.string().min(1),
  booking: z.string().min(1),
  image: imageSchema,
  ...baseContent,
});

export const cityPageSchema = z.object({
  name: z.string().min(1),
  tagline: z.string().min(1),
  summary: z.string().min(1),
  decision: z.string().min(1),
  winter: z.string().min(1),
  stay: z.string().min(1),
  ...baseContent,
});

export const foodSchema = z.object({
  name: z.string().min(1),
  city: citySchema,
  kind: z.string().min(1),
  priceBand: z.string().min(1),
  budgetFit: z.enum(['fits', 'careful', 'splurge']),
  summary: z.string().min(1),
  note: z.string().min(1),
  image: imageSchema,
  ...baseContent,
});

export const guideSchema = z.object({
  title: z.string().min(1),
  summary: z.string().min(1),
  ...baseContent,
});

export type Status = z.infer<typeof statusSchema>;
export type PriceStatus = z.infer<typeof priceStatusSchema>;
export type LabelStatus = Status | PriceStatus;
export type CitySlug = z.infer<typeof citySchema>;
export type BudgetItem = z.infer<typeof budgetItemSchema>;
export type Budget = z.infer<typeof budgetSchema>;
export type Source = z.infer<typeof sourceSchema>;
export type Trip = z.infer<typeof tripSchema>;
export type Checklist = z.infer<typeof checklistSchema>;
export type DayData = z.infer<typeof daySchema>;
