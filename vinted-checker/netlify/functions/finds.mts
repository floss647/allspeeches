import type { Config } from '@netlify/functions'
import { getStore } from '@netlify/blobs'
import { AppError, env, route } from '../lib/shared.mts'

export default route(async req => {
  const store = getStore({ name: 'finds', consistency: 'strong' })
  if (req.method === 'GET') {
    const { blobs } = await store.list()
    return { photos: Boolean(env('CLAUDE_API_KEY')), items: (await Promise.all(blobs.map(b => store.get(b.key, { type: 'json' })))).filter(Boolean) }
  }
  if (req.method === 'PUT') {
    const text = await req.text()
    if (text.length > 60_000) throw new AppError(413, 'That item is too big to save.')
    let f: any; try { f = JSON.parse(text) } catch { throw new AppError(400, 'That item couldn’t be saved.') }
    if (!/^[\w-]{8,64}$/.test(f?.id ?? '')) throw new AppError(400, 'That item couldn’t be saved.')
    await store.setJSON(f.id, f)
    return { ok: true }
  }
  const id = new URL(req.url).searchParams.get('id') ?? ''
  if (!/^[\w-]{8,64}$/.test(id)) throw new AppError(400, 'That item couldn’t be deleted.')
  await store.delete(id)
  return { ok: true }
})
export const config: Config = { path: '/api/finds', method: ['GET', 'PUT', 'DELETE'], rateLimit: { windowSize: 60, windowLimit: 60, aggregateBy: ['ip', 'domain'] } }
