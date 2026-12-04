// Geolocates prices (and spelling) for visitors in the United States.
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
  [/£3,500/g, '$4,950'], // Executive Presence Programme (from)
  [/£2,850/g, '$3,900'], // full-day team workshop (from)
  [/£1,750/g, '$2,400'], // half-day team workshop (from)
  [/£499/g, '$599'], // after-dinner speech (from)
  [/£199/g, '$250'], // 1:1 coaching (public speaking and wedding), one hour session
  [/£1,075/g, '$1,350'], // 6 coaching sessions
  [/£1,690/g, '$2,100'], // 10 coaching sessions
  [/£795/g, '$985'], // Write + Deliver
  [/£720/g, '$900'], // Nerve Free Speaker (4 sessions)
];

// JSON-LD offer swaps (compact form emitted by JSON.stringify). Matching the
// price and currency together means only these offers are changed. Crawlers
// never reach this code, so this only affects what US browsers receive.
const SCHEMA: [RegExp, string][] = [
  [/"price":"399","priceCurrency":"GBP"/g, '"price":"485","priceCurrency":"USD"'],
  [/"price":"499","priceCurrency":"GBP"/g, '"price":"599","priceCurrency":"USD"'],
  [/"price":"199","priceCurrency":"GBP"/g, '"price":"250","priceCurrency":"USD"'], // 1:1 / wedding coaching hour
  [/"price":"95","priceCurrency":"GBP"/g, '"price":"120","priceCurrency":"USD"'], // young speakers session
  [/"price":"1750","priceCurrency":"GBP"/g, '"price":"2400","priceCurrency":"USD"'], // executive & team coaching (from)
  [/"priceRange":"££"/g, '"priceRange":"$$"'], // business price band
];

// US spelling for US visitors (programme -> program, honour -> honor, etc.).
// Only words people read are changed: text between tags. Tags, attributes
// (so links such as /maid-of-honour-speech-writer/ keep working), scripts and
// styles are left exactly as they are. Style words like "whilst", "amongst"
// and "towards" are not spelling differences, so they stay. Add a pair here to
// convert another word; matching is whole-word and keeps the capitalisation.
const SPELLING: Record<string, string> = {
  analysing: 'analyzing',
  analyse: 'analyze',
  analysed: 'analyzed',
  anonymised: 'anonymized',
  apologise: 'apologize',
  apologises: 'apologizes',
  apologised: 'apologized',
  apologising: 'apologizing',
  appetisers: 'appetizers',
  behaviour: 'behavior',
  behaviours: 'behaviors',
  cancelled: 'canceled',
  cancelling: 'canceling',
  catalogued: 'cataloged',
  centre: 'center',
  centres: 'centers',
  centred: 'centered',
  cheque: 'check',
  colour: 'color',
  colours: 'colors',
  colourful: 'colorful',
  counselling: 'counseling',
  crystalises: 'crystallizes',
  customisation: 'customization',
  customisations: 'customizations',
  defence: 'defense',
  demeanour: 'demeanor',
  emphasise: 'emphasize',
  emphasised: 'emphasized',
  enamoured: 'enamored',
  enquire: 'inquire',
  enquiries: 'inquiries',
  enquiry: 'inquiry',
  epicentre: 'epicenter',
  eulogising: 'eulogizing',
  familiarise: 'familiarize',
  favour: 'favor',
  favours: 'favors',
  favourite: 'favorite',
  favourites: 'favorites',
  flavoured: 'flavored',
  fuelled: 'fueled',
  fuelling: 'fueling',
  fulfil: 'fulfill',
  galvanise: 'galvanize',
  grey: 'gray',
  honour: 'honor',
  honours: 'honors',
  honoured: 'honored',
  humour: 'humor',
  immunise: 'immunize',
  internalise: 'internalize',
  itemised: 'itemized',
  judgement: 'judgment',
  judgements: 'judgments',
  labour: 'labor',
  labouring: 'laboring',
  licence: 'license',
  litre: 'liter',
  marshalled: 'marshaled',
  memorise: 'memorize',
  memorised: 'memorized',
  memorising: 'memorizing',
  minimise: 'minimize',
  offence: 'offense',
  organisation: 'organization',
  organisations: 'organizations',
  organise: 'organize',
  organised: 'organized',
  organisers: 'organizers',
  organising: 'organizing',
  paralysed: 'paralyzed',
  personalised: 'personalized',
  practise: 'practice',
  practised: 'practiced',
  practising: 'practicing',
  pressurised: 'pressurized',
  programme: 'program',
  programmes: 'programs',
  rationalise: 'rationalize',
  realise: 'realize',
  realised: 'realized',
  realises: 'realizes',
  realising: 'realizing',
  recognise: 'recognize',
  recognised: 'recognized',
  recognising: 'recognizing',
  sabres: 'sabers',
  savour: 'savor',
  savouring: 'savoring',
  socialised: 'socialized',
  summarise: 'summarize',
  summarising: 'summarizing',
  synchronise: 'synchronize',
  terrorised: 'terrorized',
  traumatised: 'traumatized',
  travelled: 'traveled',
  travelling: 'traveling',
  tranquilliser: 'tranquilizer',
  yodelling: 'yodeling',
  plough: 'plow',
  ploughed: 'plowed',
  cosy: 'cozy',
  armoury: 'armory',
  smouldering: 'smoldering',
  acknowledgement: 'acknowledgment',
  acknowledgements: 'acknowledgments',
};
const SPELL_RE = new RegExp('\\b(' + Object.keys(SPELLING).join('|') + ')\\b', 'gi');
// Matches a script/style block or any tag (group 1), otherwise a run of text (group 2).
const TAG_OR_TEXT = /(<script\b[\s\S]*?<\/script>|<style\b[\s\S]*?<\/style>|<!--[\s\S]*?-->|<[^>]*>)|([^<]+)/gi;

function matchCase(from: string, to: string): string {
  if (from === from.toUpperCase()) return to.toUpperCase();
  if (from[0] === from[0].toUpperCase()) return to[0].toUpperCase() + to.slice(1);
  return to;
}

export function toUsSpelling(html: string): string {
  return html.replace(TAG_OR_TEXT, (m, tag?: string, text?: string) =>
    tag !== undefined ? tag : (text as string).replace(SPELL_RE, (w) => matchCase(w, SPELLING[w.toLowerCase()])));
}

// <tag ... data-usd="$X" ...>£Y  ->  <tag ... data-usd="$X" ...>$X
const DATA_USD = /(<[a-z][a-z0-9]*\b[^>]*?\sdata-usd="([^"]+)"[^>]*>)[^<]*/gi;

const BOT = /bot|crawl|spider|slurp|mediapartners|adsbot|bingpreview|facebookexternalhit|embedly|quora|pinterest|slackbot|whatsapp|telegram|applebot|yandex|baidu/i;

export function toUsd(html: string): string {
  html = html.replace(DATA_USD, (_m, open: string, usd: string) => open + usd.replace(/&amp;/g, '&'));
  for (const [re, to] of TEXT) html = html.replace(re, () => to);
  for (const [re, to] of SCHEMA) html = html.replace(re, () => to);
  return toUsSpelling(html);
}

export default async (request: Request, context: Context) => {
  const response = await context.next();

  const type = response.headers.get('content-type') || '';
  if (!type.includes('text/html')) return response;

  const country = (context.geo?.country?.code || '').toUpperCase();
  const ua = request.headers.get('user-agent') || '';

  // Crawlers always get the UK build untouched (protects UK rankings).
  if (BOT.test(ua) || !/^[A-Z]{2}$/.test(country)) return response;

  let html = await response.text();
  // Only US human visitors get dollar prices and American spelling.
  if (country === 'US') html = toUsd(html);
  // Every human visitor's country goes on <html data-country="..">, so the
  // cookie banner and consent defaults know whether this is an opt-in region
  // (UK / EEA / Switzerland) or not (see src/components/CookieConsent.astro).
  html = html.replace(/<html\b/i, `<html data-country="${country}"`);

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
