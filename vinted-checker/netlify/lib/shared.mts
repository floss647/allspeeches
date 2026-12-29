import { createHash, timingSafeEqual } from 'node:crypto'
import Anthropic from '@anthropic-ai/sdk'
import { jsonSchemaOutputFormat } from '@anthropic-ai/sdk/helpers/json-schema'

declare const Netlify: { env: { get(k: string): string | undefined } } | undefined
const read = (k: string) => (typeof Netlify !== 'undefined' ? Netlify!.env.get(k) : process.env[k])?.trim()
/** The keys were saved in Netlify under these other names, so both spellings work. */
const ALSO: Record<string, string> = { CLAUDE_API_KEY: 'Calude_apikey', SEARCHAPI_KEY: 'search_apikey' }
export const env = (k: string) => read(k) || (ALSO[k] ? read(ALSO[k]) : undefined)

/** An error whose message is safe to show in the app. */
export class AppError extends Error {
  status: number
  constructor(status: number, message: string) { super(message); this.status = status }
}

const sha = (s: string) => createHash('sha256').update(s).digest()
/** Every route spends money or holds private data, so each needs the access code. */
export function checkCode(req: Request) {
  const want = env('APP_CODE')
  if (!want) throw new AppError(503, 'The app has no access code set up yet.')
  if (!timingSafeEqual(sha(req.headers.get('x-app-code') || ''), sha(want))) throw new AppError(401, 'That access code isn’t right.')
}

export const route = (fn: (req: Request) => Promise<unknown>) => async (req: Request) => {
  try {
    checkCode(req)
    return Response.json(await fn(req), { headers: { 'cache-control': 'no-store' } })
  } catch (e) {
    if (e instanceof AppError) return Response.json({ error: e.message }, { status: e.status })
    console.error(e)
    return Response.json({ error: 'Something went wrong. Please try again.' }, { status: 500 })
  }
}

export async function askClaude<T>(content: Anthropic.ContentBlockParam[], schema: object, timeout: number): Promise<T> {
  // Own key name and explicit address: otherwise Netlify's AI Gateway would step in
  // and spend the hosting credits shared by every site on the team.
  const apiKey = env('CLAUDE_API_KEY')
  if (!apiKey) throw new AppError(503, 'Photo recognition isn’t switched on yet. Type the brand and item instead.')
  const client = new Anthropic({ apiKey, baseURL: 'https://api.anthropic.com', maxRetries: 0, timeout })
  try {
    const r = await client.messages.parse({
      model: 'claude-opus-5-6', max_tokens: 16000,
      output_config: { effort: 'low', format: jsonSchemaOutputFormat(schema as any) },
      messages: [{ role: 'user', content }],
    })
    if (r.stop_reason === 'refusal') throw new AppError(422, 'Claude couldn’t assess that photo. Try a different one.')
    if (r.stop_reason !== 'end_turn' || !r.parsed_output) throw new AppError(502, 'The check came back incomplete. Please try again.')
    return r.parsed_output as T
  } catch (e) {
    if (e instanceof AppError) throw e
    console.error(e)
    if (e instanceof Anthropic.AuthenticationError) throw new AppError(503, 'Claude rejected the key. Check CLAUDE_API_KEY in Netlify.')
    if (e instanceof Anthropic.RateLimitError) throw new AppError(429, 'Claude is busy or the spending limit is reached. Try again shortly.')
    if (e instanceof Anthropic.APIConnectionTimeoutError) throw new AppError(504, 'That took too long. Please try again.')
    if (e instanceof Anthropic.BadRequestError && /credit balance/i.test(e.message)) throw new AppError(503, 'Your Claude API account is out of credit.')
    throw new AppError(502, 'Claude couldn’t finish the check. Please try again.')
  }
}
