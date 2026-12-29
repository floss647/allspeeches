export type Listing = { id: string; title: string; brand: string; size: string; condition: string; price: number; likes: number; link: string; thumb: string }

const https = (u: unknown, host: RegExp) => { try { const x = new URL(String(u)); return x.protocol === 'https:' && host.test(x.hostname) ? x.href : '' } catch { return '' } }

/** SearchApi results to listings. Uses the item price, not the total with the buyer's fee. */
export function toListings(results: any): Listing[] {
  const seen = new Set<string>()
  return (Array.isArray(results) ? results : []).flatMap((r: any) => {
    const id = String(r?.item_id ?? ''), price = Number(r?.extracted_price)
    if (!id || seen.has(id) || !(price > 0) || r.currency !== 'GBP') return []
    seen.add(id)
    return [{ id, price, title: String(r.title ?? ''), brand: String(r.brand ?? ''), size: String(r.size ?? ''), condition: String(r.condition ?? ''), likes: Number(r.likes) || 0, link: https(r.link, /(^|\.)vinted\.co\.uk$/), thumb: https(r.thumbnail, /(^|\.)vinted\.net$/) }]
  })
}

const at = (s: number[], q: number) => { const i = (s.length - 1) * q, a = Math.floor(i); return s[a] + (s[Math.min(a + 1, s.length - 1)] - s[a]) * (i - a) }
const p2 = (n: number) => Math.round(n * 100) / 100

const words = (s: string) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f'’]/g, '').match(/[a-z0-9]+/g) ?? []
const stem = (w: string) => (w.length > 3 ? w.replace(/(es|s)$/, '') : w)
/** Without AI: a listing matches when its title and brand contain every search word. */
export function matchWords(list: Listing[], search: string) {
  const want = [...new Set(words(search).map(stem))]
  return list.filter(l => { const has = words(l.title + ' ' + l.brand).map(stem); return want.every(w => has.some(h => h === w || (w.length > 3 && h.startsWith(w)))) })
}

/** Figures come from the matched prices. A likely price from Claude must stay inside them;
 *  without one it is set a little under the middle, since these are asking prices. */
export function summarise(matches: Listing[], likely = 0) {
  const s = matches.map(m => m.price).sort((a, b) => a - b), n = s.length
  if (!n) return null
  const mid = at(s, .5), q1 = at(s, .25), q3 = at(s, .75)
  const l = Math.min(Math.max(likely > 0 ? likely : at(s, .4) * .9, s[0]), q3)
  return { count: n, min: s[0], max: s[n - 1], middle: p2(mid), low: p2(Math.min(q1, l)), likely: p2(l), high: p2(q3), confidence: n >= 8 ? 'high' : n >= 4 ? 'medium' : 'low' }
}
