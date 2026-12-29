import test from 'node:test'
import assert from 'node:assert/strict'
import { matchWords, summarise, toListings } from '../netlify/lib/pricing.mts'
import { parseCatalogue } from '../netlify/lib/vinted.mts'
import ideas, { interest } from '../netlify/functions/ideas.mts'
import prices from '../netlify/functions/prices.mts'
import identify from '../netlify/functions/identify.mts'

process.env.APP_CODE = 'right-code'; process.env.SEARCHAPI_KEY = 's'; process.env.CLAUDE_API_KEY = 'c'
const item = (id, price, x = {}) => ({ item_id: id, title: 'Barbour ' + id, brand: 'Barbour', extracted_price: price, extracted_total_price: price + 2, currency: 'GBP', likes: 3, link: 'https://www.vinted.co.uk/items/' + id, thumbnail: 'https://images1.vinted.net/' + id, ...x })
const req = (b, code = 'right-code') => new Request('https://x/api', { method: 'POST', headers: { 'x-app-code': code }, body: JSON.stringify(b) })
const blobs = new Map()
let calls, vinted, reply, page
globalThis.fetch = async (u, o) => {
  u = String(u?.url ?? u); calls.push([u, o])
  if (u.includes('blobs.test')) {
    const x = new URL(u), k = x.pathname, m = (o?.method || 'get').toUpperCase()
    if (m === 'PUT') { blobs.set(k, String(o.body)); return new Response() }
    if (m === 'DELETE') { blobs.delete(k); return new Response(null, { status: 204 }) }
    if (x.pathname.endsWith('finds')) return Response.json({ blobs: [], directories: [] })
    return blobs.has(k) ? new Response(blobs.get(k)) : new Response('', { status: 404 })
  }
  if (u.includes('vinted.co.uk/catalog')) return page(new URL(u).searchParams)
  if (u.includes('searchapi')) return vinted(new URL(u).searchParams.get('q'))
  return Response.json({ id: 'm', type: 'message', role: 'assistant', model: 'claude-opus-5-6', stop_reason: 'end_turn', content: [{ type: 'text', text: JSON.stringify(reply) }], usage: { input_tokens: 1, output_tokens: 1 } })
}
test.beforeEach(() => { calls = []; reply = { matches: [0, 1, 1, 99], likely: 500, demand: 'fast', why: 'ok' }; vinted = () => Response.json({ organic_results: [1, 2, 3, 4, 5].map(i => item(i, i * 10)) }) })

test('listings use item price and drop bad rows', () => {
  const l = toListings([item(1, 10), item(1, 10), item(2, 0), item(3, 9, { currency: 'EUR' }), item(4, 5, { link: 'javascript:x' })])
  assert.deepEqual(l.map(x => [x.id, x.price]), [['1', 10], ['4', 5]]); assert.equal(l[1].link, '')
  assert.deepEqual(toListings(undefined), [])
})
test('likely price stays inside the matched prices', () => {
  const m = toListings([10, 20, 30, 40, 50].map((p, i) => item(i + 1, p)))
  assert.deepEqual(summarise(m, 500), { count: 5, min: 10, max: 50, middle: 30, low: 20, likely: 40, high: 40, confidence: 'medium' })
  assert.equal(summarise(m, 1).likely, 10); assert.equal(summarise([], 5), null)
})
test('wrong code spends nothing', async () => {
  for (const f of [prices, identify]) assert.equal((await f(req({}, 'nope'))).status, 401)
  assert.equal(calls.length, 0)
})
test('prices: matched listings only, one search, own Claude address', async () => {
  const j = await (await prices(req({ name: 'Barbour', search: 'barbour jacket', search_wider: 'barbour' }))).json()
  assert.equal(j.stats.count, 2); assert.equal(j.stats.max, 20); assert.equal(calls.length, 2)
  assert.match(calls[0][0], /vinted\.co\.uk/); assert.match(calls[1][0], /^https:\/\/api\.anthropic\.com/)
  const b = JSON.parse(calls[1][1].body); assert.equal(b.output_config.effort, 'low'); assert.equal(b.output_config.format.type, 'json_schema')
})
test('prices: widens a thin search, and reports nothing found', async () => {
  vinted = q => Response.json({ organic_results: q === 'wide' ? [item(7, 7), item(1, 1)] : [item(1, 1)] })
  let j = await (await prices(req({ name: 'a', search: 'narrow', search_wider: 'wide' }))).json()
  assert.equal(j.scanned, 2); assert.equal(j.search, 'wide')
  vinted = () => Response.json({ organic_results: [] })
  j = await (await prices(req({ name: 'a', search: 'narrow' }))).json(); assert.equal(j.stats, null)
})
test('prices: a rejected or used-up SearchApi key falls back to Vinted', async () => {
  for (const status of [401, 429]) {
    vinted = () => Response.json({ error: 'no' }, { status }); page = () => new Response(card(1, 'Barbour jacket, brand: Barbour, 10.00 £, 12.00 £') + card(2, 'Barbour coat, brand: Barbour, 20.00 £, 22.00 £'))
    const j = await (await prices(req({ name: 'a', search: 'b' }))).json(); assert.equal(j.source, 'vinted'); assert.equal(j.scanned, 2)
  }
})
test('keys saved under the live project’s names work', async () => {
  const { CLAUDE_API_KEY, SEARCHAPI_KEY } = process.env; delete process.env.CLAUDE_API_KEY; delete process.env.SEARCHAPI_KEY
  process.env.Calude_apikey = ' c2 '; process.env.search_apikey = 's2'
  const j = await (await prices(req({ name: 'a', search: 'b' }))).json(); assert.equal(j.source, 'searchapi')
  assert.equal(new Headers(calls.at(-1)[1].headers).get('authorization'), 'Bearer c2')
  delete process.env.Calude_apikey; delete process.env.search_apikey; Object.assign(process.env, { CLAUDE_API_KEY, SEARCHAPI_KEY })
})
test('identify validates photos and sends them', async () => {
  assert.equal((await identify(req({ images: [] }))).status, 400); assert.equal(calls.length, 0)
  reply = { identified: true, name: 'x' }; assert.equal((await identify(req({ images: ['aGk='] }))).status, 200)
  assert.equal(JSON.parse(calls[0][1].body).messages[0].content[0].source.data, 'aGk=')
})

const card = (id, alt, likes = 25) => `<img src="https://images1.vinted.net/t/${id}.webp?s=1&amp;x=2" alt="${alt}" class="c" data-testid="product-item-id-${id}--image--img"/><button aria-label="Add to favourites, favourited by ${likes} users" data-testid="product-item-id-${id}--favourite" type="button">`
test('reads a Vinted search page', () => {
  const l = parseCatalogue(card(11, 'Barbour wax jacket, brand: Barbour, condition: Very good, size: XL, 150.00 £, 158.20 £') + card(12, 'Men&#x27;s Levi&#39;s, W32, brand: Levi&#39;s, condition: Good, 1,250.00 £, 1,300.00 £') + card(13, 'no price'))
  assert.deepEqual(l[0], { id: '11', price: 150, title: 'Barbour wax jacket', brand: 'Barbour', size: 'XL', condition: 'Very good', likes: 25, link: 'https://www.vinted.co.uk/items/11', thumb: 'https://images1.vinted.net/t/11.webp?s=1&x=2' })
  assert.equal(l.length, 2); assert.equal(l[1].title, "Men's Levi's, W32"); assert.equal(l[1].price, 1250); assert.equal(l[1].size, '')
})
test('word matching needs every search word', () => {
  const l = [['Barbour Bedale jackets', 'Barbour'], ['Bedale wax jacket', 'Barbour'], ['Barbour gilet', 'Barbour'], ['Bedale jacket', 'Other']].map(([title, brand], i) => ({ id: i, title, brand, price: 1 }))
  assert.deepEqual(matchWords(l, 'Barbour bedale jacket').map(x => x.id), [0, 1])
})
test('works with no keys, under its own name, and stops when refused', async () => {
  const { SEARCHAPI_KEY, CLAUDE_API_KEY } = process.env; delete process.env.SEARCHAPI_KEY; delete process.env.CLAUDE_API_KEY
  page = () => new Response([10, 20, 30, 40].map(n => card(n, `Barbour jacket, brand: Barbour, condition: Good, ${n}.00 £, ${n + 2}.00 £`)).join(''))
  const j = await (await prices(req({ name: 'Barbour jacket', search: 'barbour jacket' }))).json()
  assert.equal(j.stats.count, 4); assert.equal(j.stats.likely, 19.8); assert.equal(calls.length, 1)
  assert.match(calls[0][1].headers['user-agent'], /^charity-shop-checker/)
  calls = []; page = () => new Response('no', { status: 403 })
  assert.equal((await prices(req({ name: 'a', search: 'b' }))).status, 502); assert.equal(calls.length, 1)
  Object.assign(process.env, { SEARCHAPI_KEY, CLAUDE_API_KEY })
})

test('ideas: picks once, checks a few at a time, ranks by new adverts liked, resumes, refreshes weekly', async () => {
  process.env.NETLIFY_BLOBS_CONTEXT = btoa(JSON.stringify({ siteID: 's', token: 't', edgeURL: 'https://blobs.test', uncachedEdgeURL: 'https://blobs.test' }))
  const names = ['aaa', 'bbb', 'ccc', 'ddd', 'eee', 'fff', 'fff', 'ggg']
  reply = { ideas: names.map(n => ({ name: n, search: n, why: 'w', tip: 't' })) }
  let fail = false, n = 0
  page = q => { const s = q.get('search_text'); assert.equal(q.get('order'), 'newest_first'); if (fail) return new Response('', { status: 403 }); if (s === 'ggg') throw new DOMException('slow', 'TimeoutError'); return new Response(Array.from({ length: s === 'ggg' ? 3 : 20 }, () => card(++n, `${s} coat, brand: X, 20.00 £, 22.00 £`, s === 'fff' && n % 2 ? 4 : 0)).join('')) }
  const go = async () => { const r = await ideas(req({})); return [r.status, await r.json()] }
  assert.deepEqual(await go(), [200, { done: 0, total: 7 }])
  assert.deepEqual(await go(), [200, { done: 5, total: 7 }])
  fail = true; assert.equal((await go())[0], 502); fail = false
  const [, { list }] = await go()
  assert.deepEqual([list.ideas.length, list.ideas[0].name, list.ideas[0].liked, list.ideas[1].liked], [6, 'fff', 50, 0])
  calls = []; assert.equal((await go())[1].list.at, list.at)
  assert.equal(calls.filter(c => !c[0].includes('blobs.test')).length, 0)
  assert.equal(interest([]).liked, 0); delete process.env.NETLIFY_BLOBS_CONTEXT
})
