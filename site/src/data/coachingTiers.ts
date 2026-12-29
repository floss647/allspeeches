/*
 * 1:1 COACHING PRICES, shared by /speech-coaching/ and /communication-coaching/
 * so the two pages can never show different prices.
 */
/* EDIT THESE PRICES. gbp/unit show by default; usd/usdUnit show automatically
   for US visitors (netlify/edge-functions/geo-price.ts swaps any [data-usd]).
   Single £199 / $250. Savings are against buying single sessions:
   6 x £199 = £1,194 (save £119), 10 x £199 = £1,990 (save £300);
   6 x $250 = $1,500 (save $150), 10 x $250 = $2,500 (save $400).
   `badge` shows a label on the card. */
export interface CoachingTier {
  name: string;
  gbp: string;
  usd: string;
  unit: string;
  usdUnit?: string;
  blurb: string;
  items: string[];
  featured: boolean;
  badge?: string;
}

export const coachingTiers: CoachingTier[] = [
  {
    name: 'Single Session',
    gbp: '£199',
    usd: '$250',
    unit: 'one hour, one to one, online',
    blurb: 'Ideal for a specific talk, presentation or interview, or to try it out.',
    items: [
      'A one hour one to one session, online',
      'Work on a real talk or a specific skill',
      'Honest feedback and practical fixes',
      'A recording review so you can see the change',
    ],
    featured: false,
  },
  {
    name: '6 Sessions',
    gbp: '£1,075',
    usd: '$1,350',
    unit: '£179 a session · save £119',
    usdUnit: '$225 a session · save $150',
    blurb: 'From nerves and mindset to structure and delivery, with rehearsal and feedback throughout.',
    items: [
      'Six one hour sessions shaped around your goals',
      'From nerves and mindset to structure and delivery',
      'Rehearsal and feedback throughout',
      'The confidence to speak well in any room',
    ],
    featured: true,
    badge: 'Most popular',
  },
  {
    name: '10 Sessions',
    gbp: '£1,690',
    usd: '$2,100',
    unit: '£169 a session · save £300',
    usdUnit: '$210 a session · save $400',
    blurb: 'A lasting change in how you speak, or intensive preparation for a keynote, pitch or interview.',
    items: [
      'Ten one hour sessions at your pace',
      'Your message and script worked through with you',
      'Intensive rehearsal until it is bulletproof',
      'You walk in ready, not just prepared',
    ],
    featured: false,
    badge: 'Best value',
  },
];
