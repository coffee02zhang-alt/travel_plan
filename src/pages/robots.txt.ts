import type { APIRoute } from 'astro';
import { getTrip } from '../lib/content';

export const GET: APIRoute = ({ site }) => {
  const trip = getTrip();
  const base = import.meta.env.BASE_URL;
  const lines = ['User-agent: *', 'Allow: /'];
  if (trip.indexable && site) {
    lines.push('', `Sitemap: ${new URL(`${base}sitemap-index.xml`, site).href}`);
  }
  return new Response(`${lines.join('\n')}\n`, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
