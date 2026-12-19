import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import {
  attractionSchema,
  cityPageSchema,
  daySchema,
  foodSchema,
  guideSchema,
} from './lib/schemas';

const days = defineCollection({
  loader: glob({ pattern: '*.md', base: './content/days' }),
  schema: daySchema,
});

const cities = defineCollection({
  loader: glob({ pattern: '*.md', base: './content/cities' }),
  schema: cityPageSchema,
});

const attractions = defineCollection({
  loader: glob({ pattern: '*.md', base: './content/attractions' }),
  schema: attractionSchema,
});

const food = defineCollection({
  loader: glob({ pattern: '*.md', base: './content/food' }),
  schema: foodSchema,
});

const guides = defineCollection({
  loader: glob({ pattern: '*.md', base: './content/guides' }),
  schema: guideSchema,
});

export const collections = { days, cities, attractions, food, guides };
