import { test } from 'node:test'
import assert from 'node:assert/strict'
import { handleMcpMessage, MCP_TOOLS } from './mcp.js'

test('MCP initialize and tools/list expose all 6 Provena agent tools', async () => {
  const initResp = await handleMcpMessage({ jsonrpc: '2.0', id: 1, method: 'initialize' })
  assert.ok(initResp?.result)
  assert.equal((initResp!.result as any).serverInfo.name, 'provena-mcp')

  const listResp = await handleMcpMessage({ jsonrpc: '2.0', id: 2, method: 'tools/list' })
  const tools = (listResp!.result as any).tools
  assert.equal(tools.length, MCP_TOOLS.length)
  assert.ok(tools.some((t: any) => t.name === 'provena_get_context'))
  assert.ok(tools.some((t: any) => t.name === 'provena_ingest_opportunity'))
  assert.ok(tools.some((t: any) => t.name === 'provena_sync_source'))
  assert.ok(tools.some((t: any) => t.name === 'provena_get_digest'))
  assert.ok(tools.some((t: any) => t.name === 'provena_decide_opportunity'))
  assert.ok(tools.some((t: any) => t.name === 'provena_prepare_cv'))
  assert.ok(tools.some((t: any) => t.name === 'provena_create_application'))
})

test('MCP tools/call routes provena_get_context and provena_evaluate_opportunity to Provena HTTP API', async () => {
  const originalFetch = globalThis.fetch
  const calls: Array<{ url: string; method?: string }> = []
  try {
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = typeof input === 'string' ? input : input instanceof URL ? input.toString() : input.url
      calls.push({ url, method: init?.method })
      if (url.endsWith('/api/agent/context')) {
        return new Response(JSON.stringify({ product: { name: 'Provena' } }), { status: 200 })
      }
      if (url.endsWith('/api/evaluate')) {
        return new Response(JSON.stringify({ verdict: 'strong-candidate' }), { status: 200 })
      }
      return new Response('Not found', { status: 404 })
    }) as typeof fetch

    const ctxResp = await handleMcpMessage(
      { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name: 'provena_get_context', arguments: {} } },
      'https://provena.example',
    )
    const ctxPayload = JSON.parse((ctxResp!.result as any).content[0].text)
    assert.equal(ctxPayload.product.name, 'Provena')

    const evalResp = await handleMcpMessage(
      {
        jsonrpc: '2.0',
        id: 4,
        method: 'tools/call',
        params: { name: 'provena_evaluate_opportunity', arguments: { jd: 'Staff TypeScript Engineer' } },
      },
      'https://provena.example',
    )
    const evalPayload = JSON.parse((evalResp!.result as any).content[0].text)
    assert.equal(evalPayload.verdict, 'strong-candidate')
    assert.equal(calls.length, 2)
    assert.equal(calls[1]!.method, 'POST')
  } finally {
    globalThis.fetch = originalFetch
  }
})
