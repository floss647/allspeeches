/**
 * Single source of truth for business data (NAP), social profiles and the
 * placeholders only Adrian can fill. Update the `TODO` values before launch, 
 * every page, schema block, footer and the llms.txt read from here.
 */

export const SITE = {
  name: 'All Speeches Great and Small',
  shortName: 'All Speeches Great & Small',
  url: 'https://www.allspeechesgreatandsmall.com',
  description:
    'Bespoke professional speech writing for weddings and special occasions.',
  founder: 'Adrian Simpson',
  founderUrlPath: '/about-adrian-simpson-speechwriter/',

  // NAP, keep byte-identical wherever it appears.
  email: 'adrian@allspeechesgreatandsmall.com', // confirmed
  addressRegion: 'East Sussex',
  addressCountry: 'GB',
  areaServed: 'United Kingdom',

  // Reviews, confirmed real figures (reviews.io store all-speeches-great-and-small).
  rating: '4.9',
  reviewCount: '421',
  reviewsProfileUrl: 'https://www.reviews.io/company-reviews/store/all-speeches-great-and-small',

  // Turnaround used across service copy. Confirmed: 7 days (1 week).
  turnaround: '7',

  price: '399',
  priceCurrency: 'GBP',

  social: [
    'https://uk.linkedin.com/in/adrian-simpson-861485178',
    'https://www.facebook.com/allspeechesgreatandsmall/',
    'https://x.com/allspeech',
    'https://www.youtube.com/@Allspeechesgreatandsmallgp',
  ],

  // 'As featured in' press strip (site-wide). Text wordmarks for now;
  // add a `logo` (path under /public, e.g. '/press/the-times.svg') to show
  // the real logo, and/or a `url` to link the entry to the coverage.
  featuredIn: [
    { name: 'Mail Online', logo: '/press/mail-online.png' },
    { name: 'BBC Radio 2', logo: '/press/bbc-radio-2.png' },
    { name: 'The Daily Telegraph', logo: '/press/the-daily-telegraph.png' },
    { name: 'The Times', logo: '/press/the-times.png' },
    { name: 'The Sunday Times', logo: '/press/the-sunday-times.png' },
    { name: 'HuffPost' },
  ] as { name: string; url?: string; logo?: string }[],

  // Default share image, 1200x630 branded image still to be created.
  ogImage: '/images/adrian-portrait.jpg',

  // Coaching pages (used to tell a coaching enquiry from a speechwriting one).
  coachingPaths: ['/speech-coaching', '/communication-coaching', '/wedding-speech-coaching', '/executive-speaking-coaching', '/young-speakers'],

  // Google Ads conversion tracking (account AW-968218322). Each enquiry type
  // fires its own conversion action; a blank label fires nothing.
  //   speechwriting: contact-form speech enquiries
  //   coaching:      coaching enquiries (contact form coaching option, coaching
  //                  form) and Calendly bookings on the coaching pages
  //   booking:       "request a call" pop-up on non-coaching pages
  googleAdsId: 'AW-968218322',
  adsLabels: {
    speechwriting: '2zCFCITfnMEcENKt180D',
    coaching: '3rqoCN6BwMIdENKt180D',
    booking: 'kKWRCODloPccENKt180D',
  },

  // Meta (Facebook / Instagram) pixel ID from Meta Events Manager. Blank = off.
  // Loaded only with marketing consent; every enquiry fires a Meta "Lead".
  metaPixelId: '708154531524257', // "ASGAS 2024" pixel (Meta emails, Oct 2024 & Jul 2025)

  // Kit (kit.com) form for the free guide at /free-guide/: the number in the
  // form's URL. Blank = the page builds but the form can't subscribe anyone.
  kitFormId: '10433636',

  // GA4 Measurement ID (reuses the existing property so history is preserved).
  // Loads via gtag only after the visitor accepts cookies.
  ga4Id: 'G-99R1G1B2LC',

  // Contact form. Leave blank to use Netlify Forms (needs form detection
  // enabled in Netlify). To bypass Netlify entirely, paste a Formspree form
  // endpoint here (free at formspree.io), e.g. 'https://formspree.io/f/abcdwxyz'
  // and the contact form will post there instead and email you directly.
  formEndpoint: 'https://formspree.io/f/mkoaagyj',

  // Calendly link for the free 15-minute coaching discovery call. Used ONLY on
  // the pages in calendlyPaths (the coaching pages): there every "Book a call"
  // CTA opens the Calendly popup, and a completed booking is recorded in GA4
  // as generate_lead (lead_type coaching_call) plus coaching_call_booked. Every other
  // page keeps the built-in Formspree request-a-call form. Blank = off everywhere.
  calendlyUrl: 'https://calendly.com/adrian-allspeechesgreatandsmall/book-a-discovery-call',
  calendlyPaths: ['/speech-coaching', '/communication-coaching', '/executive-speaking-coaching', '/wedding-speech-coaching', '/young-speakers'],
} as const;

/**
 * Every page is served with a trailing slash: Astro's `directory` build emits
 * `/page/index.html` and Netlify 301-redirects the no-slash form to it. The
 * canonical URL, sitemap, JSON-LD and internal links must therefore ALL use
 * the trailing-slash form — otherwise the declared canonical points at a URL
 * that redirects, and Google files the page under "Page with redirect" and
 * stops ranking it. (That mismatch is what sank every non-slash page after the
 * rebuild while the slash pages, e.g. /best-man-speeches/, survived.)
 */
export function canonicalPath(path: string): string {
  if (path === '/') return '/';
  return path.endsWith('/') ? path : path + '/';
}

/** Resolve a path to an absolute canonical URL on the www host. */
export function abs(path: string): string {
  if (path.startsWith('http')) return path;
  return new URL(canonicalPath(path), SITE.url).href;
}

/** Replace the kit placeholders in any copy string with config values. */
export function fill(text: string): string {
  return text
    .replace(/\[REVIEW_COUNT\]/g, SITE.reviewCount)
    .replace(/\[RATING\]/g, SITE.rating)
    .replace(/\[X\]/g, SITE.turnaround);
}

/** The Calendly link to use on this page, or '' where Calendly is off. */
export function calendlyFor(path: string): string {
  const here = path.replace(/\/+$/, '') || '/';
  return SITE.calendlyUrl && (SITE.calendlyPaths as readonly string[]).includes(here) ? SITE.calendlyUrl : '';
}
