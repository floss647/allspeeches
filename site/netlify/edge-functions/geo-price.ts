// Geolocates prices for visitors in the United States.
//
// The site is built once with UK pricing (GBP). This edge function rewrites
// the HTML on the fly for US human visitors (by IP country), swapping every
// visible price to USD. Everyone else, and all search crawlers, get the UK
// version untouched, which protects UK search rankings.
//
// This is the ONE place prices are geolocated. Two mechanisms feed it:
//   1. data-usd attributes: any element written as
//        <p data-usd="$1,050">£780</p>
//      has its text replaced with the attribute value. The coaching price
//      cards use this, so each page's USD figure sits next to its GBP one
//      in the page source (see the `tiers` arrays).
//   2. The TEXT / SCHEMA tables below, for prices that appear in running copy
//      (service pages, FAQs, terms) rather than in a tagged element.
//
// To add or change a US price: set `usd` on the card in the page source, or
// add a pair to TEXT below.

import type { Config, Context } from 'https://edge.netlify.com';

// Visible-text swaps. Matched exactly, so each amount must only ever mean the
// one product. Amounts are written with a function replacer below, so a "$"
// in the replacement is always literal.
const TEXT: [RegExp, string][] = [
  [/£399/g, '$485'], // bespoke speech (wedding, eulogy, review)
  [/£2,500/g, '$3,400'], // corporate team training day (from)
  [/£2,750/g, '$3,750'], // individual executive coaching (from)
  [/£499/g, '$599'], // after-dinner speech (from)
  [/£145/g, '$175'], // one hour coaching session (search descriptions, pricing intro)
];

// JSON-LD offer swaps (compact form emitted by JSON.stringify). Matching the
// price and currency together means only these offers are changed. Crawlers
// never reach this code, so this only affects what US browsers receive.
const SCHEMA: [RegExp, string][] = [
  [/"price":"399","priceCurrency":"GBP"/g, '"price":"485","priceCurrency":"USD"'],
  [/"price":"499","priceCurrency":"GBP"/g, '"price":"599","priceCurrency":"USD"'],
  [/"price":"145","priceCurrency":"GBP"/g, '"price":"175","priceCurrency":"USD"'], // coaching hour
  [/"price":"95","priceCurrency":"GBP"/g, '"price":"120","priceCurrency":"USD"'], // young speakers session
  [/"price":"2500","priceCurrency":"GBP"/g, '"price":"3400","priceCurrency":"USD"'], // team training day
  [/"priceRange":"££"/g, '"priceRange":"$$"'], // business price band
];

// <tag ... data-usd="$X" ...>£Y  ->  <tag ... data-usd="$X" ...>$X
const DATA_USD = /(<[a-z][a-z0-9]*\b[^>]*?\sdata-usd="([^"]+)"[^>]*>)[^<]*/gi;

const BOT = /bot|crawl|spider|slurp|mediapartners|adsbot|bingpreview|facebookexternalhit|embedly|quora|pinterest|slackbot|whatsapp|telegram|applebot|yandex|baidu/i;

export function toUsd(html: string): string {
  html = html.replace(DATA_USD, (_m, open: string, usd: string) => open + usd.replace(/&amp;/g, '&'));
  for (const [re, to] of TEXT) html = html.replace(re, () => to);
  for (const [re, to] of SCHEMA) html = html.replace(re, () => to);
  return html;
}

export default async (request: Request, context: Context) => {
  const response = await context.next();

  const type = response.headers.get('content-type') || '';
  if (!type.includes('text/html')) return response;

  const country = context.geo?.country?.code;
  const ua = request.headers.get('user-agent') || '';

  // Only US human visitors get the converted version.
  if (country !== 'US' || BOT.test(ua)) return response;

  const html = toUsd(await response.text());

  const headers = new Headers(response.headers);
  headers.delete('content-length');
  headers.set('Netlify-Vary', 'country'); // vary cache by country
  return new Response(html, { status: response.status, headers });
};

export const config: Config = {
  path: '/*',
  excludedPath: [
    '/images/*', '/press/*', '/_astro/*',
    '/*.xml', '/*.txt', '/*.ico', '/*.json', '/*.webmanifest',
    '/*.png', '/*.jpg', '/*.jpeg', '/*.webp', '/*.svg', '/*.gif',
    '/*.css', '/*.js', '/*.woff', '/*.woff2',
  ],
};
