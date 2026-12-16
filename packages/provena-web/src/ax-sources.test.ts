import { test } from 'node:test'
import assert from 'node:assert/strict'
import worker from './index.js'

function createMockKv(): KVNamespace {
  const store = new Map<string, string>()
  return {
    get: async (key: string, type?: string) => {
      const val = store.get(key)
      if (val === undefined) return null
      return type === 'json' ? JSON.parse(val) : val
    },
    put: async (key: string, val: string) => { store.set(key, val) },
    delete: async (key: string) => { store.delete(key) },
    list: async () => ({ keys: [...store.keys()].map(name => ({ name })), list_complete: true }),
    getWithMetadata: async () => ({ value: null, metadata: null }),
  } as unknown as KVNamespace
}

const EMPTY_ENV = {} as any

test('GET /llms.txt and HEAD /llms.txt expose machine-readable agent manifest', async () => {
  const getRes = await worker.fetch(new Request('https://provena.example/llms.txt'), EMPTY_ENV)
  assert.equal(getRes.status, 200)
  assert.match(getRes.headers.get('Content-Type') ?? '', /text\/plain/)
  const text = await getRes.text()
  assert.match(text, /# Provena/)
  assert.match(text, /\/api\/agent\/context/)
  assert.match(text, /\/api\/opportunities\/ingest-item/)
  assert.match(text, /\/api\/opportunities\/ingest/)

  const headRes = await worker.fetch(new Request('https://provena.example/llms.txt', { method: 'HEAD' }), EMPTY_ENV)
  assert.equal(headRes.status, 200)
  assert.equal(await headRes.text(), '')
})

test('GET /api/agent/context returns one-shot structured profile, compass, sources, and endpoints', async () => {
  const res = await worker.fetch(new Request('https://provena.example/api/agent/context'), EMPTY_ENV)
  assert.equal(res.status, 200)
  assert.match(res.headers.get('Content-Type') ?? '', /application\/json/)
  const body = await res.json() as any
  assert.equal(body.product?.name, 'Provena')
  assert.ok(body.identity?.name)
  assert.ok(body.compass?.readiness)
  assert.deepEqual(body.sources?.supportedProviders, ['greenhouse', 'ashby', 'lever', 'workable', 'recruitee', 'rss'])
  assert.ok(Array.isArray(body.sources?.items))
  assert.equal(body.endpoints?.ingestItem, 'POST /api/opportunities/ingest-item')
})

test('POST /api/opportunities/ingest-item evaluates and persists a structured opportunity', async () => {
  const mockKv = createMockKv()
  const req = new Request('https://provena.example/api/opportunities/ingest-item', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      title: 'Staff TypeScript Engineer',
      company: 'Acme AI',
      url: 'https://acme.ai/jobs/staff-ts',
      location: 'Remote (Europe)',
      source: 'agent',
      description: 'Looking for a Staff Engineer experienced in TypeScript, distributed systems, and Node.js architecture.',
    }),
  })
  const res = await worker.fetch(req, { PROVENA_KV: mockKv })
  assert.equal(res.status, 201)
  const data = await res.json() as any
  assert.equal(data.stored, true)
  assert.ok(data.id)
  assert.equal(typeof data.verdict, 'string')
  assert.ok(data.verdict.length > 0)
  assert.ok(data.assessment)
  assert.ok(data.professionalFit)

  const badReq = new Request('https://provena.example/api/opportunities/ingest-item', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ title: 'Missing description' }),
  })
  const badRes = await worker.fetch(badReq, { PROVENA_KV: mockKv })
  assert.equal(badRes.status, 400)
})

test('POST /api/opportunities/ingest supports Ashby URLs and Lever boards', async () => {
  const originalFetch = globalThis.fetch
  const mockKv = createMockKv()

  try {
    globalThis.fetch = (async (input: RequestInfo | URL) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
      if (url.includes('api.ashbyhq.com/posting-api/job-board/anthropic')) {
        return new Response(JSON.stringify({
          jobs: [
            {
              id: 'ashby-1',
              title: 'Principal Systems Engineer',
              location: 'Remote',
              jobUrl: 'https://jobs.ashbyhq.com/anthropic/ashby-1',
              descriptionPlain: 'Build distributed TypeScript and Node.js systems.',
              publishedAt: '2026-04-01T00:00:00Z',
            },
          ],
        }), { status: 200, headers: { 'Content-Type': 'application/json' } })
      }
      if (url.includes('api.lever.co/v0/postings/linear')) {
        return new Response(JSON.stringify([
          {
            id: 'lever-1',
            text: 'Senior Product Engineer',
            hostedUrl: 'https://jobs.lever.co/linear/lever-1',
            categories: { location: 'Europe Remote', team: 'Core' },
            descriptionPlain: 'TypeScript, React, and systems architecture.',
            createdAt: 1743465600000,
          },
        ]), { status: 200, headers: { 'Content-Type': 'application/json' } })
      }
      return new Response('Not found', { status: 404 })
    }) as typeof fetch

    const ashbyRes = await worker.fetch(new Request('https://provena.example/api/opportunities/ingest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: 'https://jobs.ashbyhq.com/anthropic' }),
    }), { PROVENA_KV: mockKv })
    assert.equal(ashbyRes.status, 200)
    const ashbyBody = await ashbyRes.json() as any
    assert.equal(ashbyBody.provider, 'ashby')
    assert.equal(ashbyBody.boardToken, 'anthropic')
    assert.equal(ashbyBody.fetchedCount, 1)
    assert.equal(ashbyBody.newlyAddedCount, 1)

    const leverRes = await worker.fetch(new Request('https://provena.example/api/opportunities/ingest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ boardToken: 'linear', provider: 'lever' }),
    }), { PROVENA_KV: mockKv })
    assert.equal(leverRes.status, 200)
    const leverBody = await leverRes.json() as any
    assert.equal(leverBody.provider, 'lever')
    assert.equal(leverBody.boardToken, 'linear')
    assert.equal(leverBody.fetchedCount, 1)
    assert.equal(leverBody.newlyAddedCount, 1)
    assert.equal(leverBody.totalMemoryCount, 2)

    const sourcesRes = await worker.fetch(new Request('https://provena.example/api/sources'), { PROVENA_KV: mockKv })
    assert.equal(sourcesRes.status, 200)
    const sourcesData = await sourcesRes.json() as any
    const ashbySource = sourcesData.sources.find((s: any) => s.provider === 'Ashby' && s.token === 'anthropic')
    const leverSource = sourcesData.sources.find((s: any) => s.provider === 'Lever' && s.token === 'linear')
    assert.ok(ashbySource, 'Ashby source should be registered')
    assert.ok(leverSource, 'Lever source should be registered')
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('GET /sources inline scripts have valid JavaScript syntax and hydrated sources', async () => {
  const res = await worker.fetch(new Request('https://provena.example/sources'), EMPTY_ENV)
  assert.equal(res.status, 200)
  const html = await res.text()
  assert.match(html, /window\.__INITIAL_SOURCES__=\[/)
  assert.ok(!html.includes("decision === 'new'"), 'SOURCES_PAGE must not contain stray inbox decision references')
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]!)
  assert.ok(scripts.length >= 2)
  for (const script of scripts) {
    assert.doesNotThrow(() => new Function(script), 'Inline script must parse cleanly')
  }
})

test('PATCH and DELETE /api/sources pause, resume, and remove observed sources', async () => {
  const originalFetch = globalThis.fetch
  const mockKv = createMockKv()
  try {
    globalThis.fetch = (async () =>
      new Response(`<?xml version="1.0"?><rss version="2.0"><channel><item><title>Staff Go Engineer</title><link>https://feeds.example.com/jobs/1</link><description>Go, TypeScript, Postgres</description></item></channel></rss>`, {
        status: 200,
        headers: { 'Content-Type': 'application/xml' },
      })
    ) as typeof fetch

    const ingestRes = await worker.fetch(new Request('https://provena.example/api/opportunities/ingest', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: 'https://feeds.example.com/jobs.rss' }),
    }), { PROVENA_KV: mockKv })
    assert.equal(ingestRes.status, 200)
    const ingested = await ingestRes.json() as any
    assert.equal(ingested.provider, 'rss')
    assert.equal(ingested.fetchedCount, 1)

    const token = ingested.boardToken
    const patchRes = await worker.fetch(new Request('https://provena.example/api/sources', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token, status: 'Paused' }),
    }), { PROVENA_KV: mockKv })
    assert.equal(patchRes.status, 200)
    const patched = await patchRes.json() as any
    assert.equal(patched.status, 'Paused')

    const delRes = await worker.fetch(new Request(`https://provena.example/api/sources?token=${encodeURIComponent(token)}`, {
      method: 'DELETE',
    }), { PROVENA_KV: mockKv })
    assert.equal(delRes.status, 200)
    const deleted = await delRes.json() as any
    assert.equal(deleted.deleted, true)

    const listRes = await worker.fetch(new Request('https://provena.example/api/sources?fresh=1'), { PROVENA_KV: mockKv })
    const listData = await listRes.json() as any
    assert.equal(listData.sources.find((s: any) => s.token === token), undefined)
  } finally {
    globalThis.fetch = originalFetch
  }
})

test('GET /api/digest returns JSON and Markdown summaries', async () => {
  const jsonRes = await worker.fetch(new Request('https://provena.example/api/digest?limit=5'), EMPTY_ENV)
  assert.equal(jsonRes.status, 200)
  const digest = await jsonRes.json() as any
  assert.ok(digest.generatedAt)
  assert.ok(Array.isArray(digest.needsAttention))
  assert.ok(Array.isArray(digest.worthConsidering))
  assert.ok(Array.isArray(digest.activeSources))

  const mdRes = await worker.fetch(new Request('https://provena.example/api/digest?format=markdown'), EMPTY_ENV)
  assert.equal(mdRes.status, 200)
  assert.match(mdRes.headers.get('Content-Type') ?? '', /text\/markdown/)
  const md = await mdRes.text()
  assert.match(md, /# Provena Digest/)
})
