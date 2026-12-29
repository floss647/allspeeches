import { AppError, env } from './shared.mts'
import { toListings, type Listing } from './pricing.mts'

const unescape = (s: string) => s.replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16))).replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(+d))
  .replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&')

/** Reads the listings from a public Vinted search page. Each picture's description holds
 *  "title, brand: X, condition: Y, size: Z, 150.00 £, 158.20 £" (item price, then price with fee). */
export function parseCatalogue(html: string): Listing[] {
  const rows = []
  for (const [tag, id] of html.matchAll(/<img\b[^>]*data-testid="product-item-id-(\d+)--image--img"[^>]*>/g)) {
    const alt = unescape(tag.match(/\balt="([^"]*)"/)?.[1] ?? ''), src = unescape(tag.match(/\bsrc="([^"]*)"/)?.[1] ?? '')
    const price = alt.match(/(?:£\s?([\d,]+(?:\.\d+)?)|([\d,]+(?:\.\d+)?)\s?£)/)
    if (!price) continue
    const head = alt.slice(0, price.index), part = (k: string) => head.match(new RegExp(`, ${k}: (.*?)(?=, (?:brand|condition|size): |,\\s*$)`))?.[1] ?? ''
    const likes = html.match(new RegExp(`aria-label="[^"]*?(\\d+)[^"]*" data-testid="product-item-id-${id}--favourite"`))?.[1]
    rows.push({ item_id: id, title: head.split(/, (?:brand|condition|size): /)[0].replace(/,\s*$/, ''), brand: part('brand'), condition: part('condition'), size: part('size'), currency: 'GBP', extracted_price: Number((price[1] ?? price[2]).replace(/,/g, '')), likes, link: `https://www.vinted.co.uk/items/${id}`, thumbnail: src })
  }
  return toListings(rows)
}

/** One ordinary page request per check, under the app's own name. If Vinted says no,
 *  the app stops and says so: no disguises, retries or rotating addresses. */
async function fromVinted(q: string, newest = false): Promise<Listing[]> {
  let res: Response, html: string
  try {
    res = await fetch('https://www.vinted.co.uk/catalog?' + new URLSearchParams({ search_text: q, ...(newest && { order: 'newest_first' }) }), { headers: { 'user-agent': 'charity-shop-checker/1.0', 'accept-language': 'en-GB' }, signal: AbortSignal.timeout(16_000) })
    html = await res.text()
  } catch (e) { console.error(e); throw new AppError(504, 'Vinted didn’t answer. Please try again.') }
  if (!res.ok) { console.error('Vinted', res.status); throw new AppError(502, 'Vinted isn’t letting the app read prices at the moment. Use the Open on Vinted button instead.') }
  const list = parseCatalogue(html)
  if (!list.length && !/feed-grid|catalog/.test(html)) throw new AppError(502, 'Vinted’s page has changed, so the app can’t read the prices.')
  return list
}

async function fromSearchApi(q: string, key: string): Promise<Listing[]> {
  let res: Response, j: any
  try {
    res = await fetch('https://www.searchapi.io/api/v1/search?' + new URLSearchParams({ engine: 'vinted_search', vinted_domain: 'vinted.co.uk', q }), { headers: { authorization: `Bearer ${key}` }, signal: AbortSignal.timeout(16_000) })
    j = await res.json()
  } catch (e) { console.error(e); throw new AppError(504, 'The Vinted price search didn’t answer. Please try again.') }
  if (res.ok) return toListings(j.organic_results)
  console.error('SearchApi', res.status, j?.error)
  if (res.status === 401) throw new AppError(503, 'SearchApi rejected the key. Check SEARCHAPI_KEY in Netlify.')
  if (res.status === 429) throw new AppError(429, 'SearchApi says you’ve used up your searches for now.')
  if (/no results|did(n't| not) return any/i.test(String(j?.error))) return []
  throw new AppError(502, 'The Vinted price search failed. Please try again.')
}

/** For the ideas list. Always Vinted's page, to keep SearchApi's searches for checks in the shop. */
export const newestOnVinted = (q: string) => fromVinted(q, true)

/** SearchApi when its key is set; Vinted's own search page without one, or when the key is refused or used up. */
export async function searchVinted(q: string): Promise<{ list: Listing[]; source: 'vinted' | 'searchapi' }> {
  const key = env('SEARCHAPI_KEY')
  const direct = async () => ({ list: await fromVinted(q), source: 'vinted' as const })
  if (!key) return direct()
  try { return { list: await fromSearchApi(q, key), source: 'searchapi' } } catch (e) {
    if (e instanceof AppError && (e.status === 503 || e.status === 429)) return direct()
    throw e
  }
}
