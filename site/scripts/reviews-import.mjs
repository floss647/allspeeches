/**
 * Saves every company review from REVIEWS.io into src/data/reviews.json, so the
 * site can show them without a REVIEWS.io subscription. Every rating is kept.
 * Only public fields are stored: no order numbers or customer ids.
 *
 *   node scripts/reviews-import.mjs
 *
 * Only works while REVIEWS.io still serves the store. It refuses to overwrite
 * the saved file with an incomplete or smaller set. New reviews can also be
 * added to the JSON by hand.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const OUT = new URL('../src/data/reviews.json', import.meta.url);
const API = 'https://api.reviews.co.uk/merchant/reviews?store=all-speeches-great-and-small&per_page=100&page=';
const clean = (s) => (s ?? '').replace(/\r\n?/g, '\n').replace(/\n{3,}/g, '\n\n').trim();

const byId = new Map();
let expected = 0;
for (let page = 0, pages = 1; page < pages; page++) {
  const res = await fetch(API + page);
  if (!res.ok) throw new Error(`REVIEWS.io returned ${res.status} for page ${page}`);
  const data = await res.json();
  pages = data.total_pages;
  expected = data.stats.total_reviews;
  for (const r of data.reviews) byId.set(r.store_review_id, r);
}

const reviews = [...byId.values()]
  .sort((a, b) => b.date_created.localeCompare(a.date_created))
  .map((r) => {
    const reply = r.replies.map((x) => clean(x.comments)).filter(Boolean).join('\n\n');
    return {
      name: [r.reviewer.first_name, r.reviewer.last_name].map(clean).filter(Boolean).join(' '),
      date: r.date_created.slice(0, 10),
      rating: r.rating,
      text: clean(r.comments),
      ...(reply && { reply }),
    };
  });

const old = existsSync(OUT) ? JSON.parse(readFileSync(OUT, 'utf8')) : [];
const saved = old.length;
// Speech types are added by hand, so carry them over.
const key = (r) => `${r.date}|${r.name}|${r.text}`;
const types = new Map(old.filter((r) => r.type).map((r) => [key(r), r.type]));
for (const r of reviews) if (types.has(key(r))) r.type = types.get(key(r));

if (!reviews.length || reviews.length !== expected || reviews.length < saved) {
  throw new Error(`Got ${reviews.length} reviews, expected ${expected} (${saved} already saved). Nothing written.`);
}
writeFileSync(OUT, JSON.stringify(reviews, null, 2) + '\n');
console.log(`Saved ${reviews.length} reviews.`);
