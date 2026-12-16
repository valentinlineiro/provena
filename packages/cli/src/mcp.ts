import { createInterface } from 'node:readline'

export interface JsonRpcRequest {
  jsonrpc: '2.0'
  id?: string | number | null
  method: string
  params?: Record<string, unknown>
}

export interface JsonRpcResponse {
  jsonrpc: '2.0'
  id: string | number | null
  result?: unknown
  error?: { code: number; message: string }
}

const DEFAULT_BASE_URL = 'https://provena.valentinlineiro.workers.dev'

export const MCP_TOOLS = [
  {
    name: 'provena_get_context',
    description: 'Fetch Provena canonical professional identity, Career Compass readiness/strengths/gaps, active observation sources, and API endpoints in one call.',
    inputSchema: { type: 'object', properties: {}, additionalProperties: false },
  },
  {
    name: 'provena_evaluate_opportunity',
    description: 'Deterministically evaluate a job description (raw text or URL) against the canonical Provena identity using Protocol v1.',
    inputSchema: {
      type: 'object',
      properties: {
        jd: { type: 'string', description: 'Raw job description text.' },
        url: { type: 'string', description: 'Public job posting URL to fetch and evaluate.' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'provena_ingest_opportunity',
    description: 'Ingest a structured opportunity into Provena, evaluate it immediately with Protocol v1, and persist it to the Attention Inbox.',
    inputSchema: {
      type: 'object',
      required: ['title', 'description'],
      properties: {
        title: { type: 'string' },
        company: { type: 'string' },
        url: { type: 'string' },
        location: { type: 'string' },
        description: { type: 'string' },
        source: { type: 'string', description: 'Source label, e.g. agent, manual, linkedin.' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'provena_list_sources',
    description: 'List active observation sources (Greenhouse, Ashby, Lever, Workable, Recruitee, RSS/Atom) monitored by Provena.',
    inputSchema: {
      type: 'object',
      properties: {
        fresh: { type: 'boolean', description: 'Bypass edge cache and read directly from storage.' },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'provena_sync_source',
    description: 'Connect or sync a job board (Greenhouse, Ashby, Lever, Workable, Recruitee) or RSS/Atom feed URL into Provena.',
    inputSchema: {
      type: 'object',
      properties: {
        url: { type: 'string', description: 'Careers page URL or RSS/Atom feed URL (auto-detects provider).' },
        boardToken: { type: 'string', description: 'Board token when not passing a full URL.' },
        provider: { type: 'string', enum: ['greenhouse', 'ashby', 'lever', 'workable', 'recruitee', 'rss'] },
      },
      additionalProperties: false,
    },
  },
  {
    name: 'provena_list_inbox',
    description: 'List evaluated opportunities from the Provena Attention Inbox.',
    inputSchema: {
      type: 'object',
      properties: {
        tab: { type: 'string', enum: ['needs-attention', 'consider', 'unresolved', 'all'], default: 'needs-attention' },
        limit: { type: 'number', default: 20 },
      },
      additionalProperties: false,
    },
  },
] as const

async function callJsonApi(url: string, init?: RequestInit): Promise<unknown> {
  const res = await fetch(url, init)
  const text = await res.text()
  let parsed: unknown
  try {
    parsed = JSON.parse(text)
  } catch {
    parsed = { raw: text }
  }
  if (!res.ok) {
    throw new Error(`HTTP ${res.status} from ${url}: ${typeof parsed === 'string' ? parsed : JSON.stringify(parsed)}`)
  }
  return parsed
}

export async function handleMcpMessage(
  msg: JsonRpcRequest,
  baseUrl: string = process.env.PROVENA_URL || DEFAULT_BASE_URL,
): Promise<JsonRpcResponse | null> {
  const cleanBase = baseUrl.replace(/\/+$/, '')

  if (msg.method === 'notifications/initialized' || msg.method === 'notifications/cancelled') {
    return null
  }

  const id = msg.id ?? null

  if (msg.method === 'initialize') {
    return {
      jsonrpc: '2.0',
      id,
      result: {
        protocolVersion: '2024-11-05',
        capabilities: { tools: {} },
        serverInfo: { name: 'provena-mcp', version: '0.7.0' },
      },
    }
  }

  if (msg.method === 'ping') {
    return { jsonrpc: '2.0', id, result: {} }
  }

  if (msg.method === 'tools/list') {
    return { jsonrpc: '2.0', id, result: { tools: MCP_TOOLS } }
  }

  if (msg.method === 'tools/call') {
    const name = String(msg.params?.name ?? '')
    const args = (msg.params?.arguments ?? {}) as Record<string, unknown>

    try {
      let data: unknown
      switch (name) {
        case 'provena_get_context':
          data = await callJsonApi(`${cleanBase}/api/agent/context`)
          break
        case 'provena_evaluate_opportunity':
          if (typeof args.url === 'string' && args.url.trim()) {
            data = await callJsonApi(`${cleanBase}/api/evaluate-url`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ url: args.url }),
            })
          } else if (typeof args.jd === 'string' && args.jd.trim()) {
            data = await callJsonApi(`${cleanBase}/api/evaluate`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ jd: args.jd }),
            })
          } else {
            throw new Error('Provide either "jd" or "url".')
          }
          break
        case 'provena_ingest_opportunity':
          data = await callJsonApi(`${cleanBase}/api/opportunities/ingest-item`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(args),
          })
          break
        case 'provena_list_sources':
          data = await callJsonApi(`${cleanBase}/api/sources${args.fresh ? '?fresh=1' : ''}`)
          break
        case 'provena_sync_source':
          data = await callJsonApi(`${cleanBase}/api/opportunities/ingest`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(args),
          })
          break
        case 'provena_list_inbox': {
          const tab = typeof args.tab === 'string' ? args.tab : 'needs-attention'
          const limit = typeof args.limit === 'number' ? args.limit : 20
          data = await callJsonApi(`${cleanBase}/api/opportunities?tab=${encodeURIComponent(tab)}&limit=${limit}`)
          break
        }
        default:
          return {
            jsonrpc: '2.0',
            id,
            error: { code: -32601, message: `Unknown tool: ${name}` },
          }
      }

      return {
        jsonrpc: '2.0',
        id,
        result: {
          content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
        },
      }
    } catch (e) {
      return {
        jsonrpc: '2.0',
        id,
        result: {
          isError: true,
          content: [{ type: 'text', text: e instanceof Error ? e.message : String(e) }],
        },
      }
    }
  }

  return {
    jsonrpc: '2.0',
    id,
    error: { code: -32601, message: `Method not found: ${msg.method}` },
  }
}

export async function startMcpServer(baseUrl: string = process.env.PROVENA_URL || DEFAULT_BASE_URL): Promise<void> {
  const rl = createInterface({ input: process.stdin, crlfDelay: Infinity })
  for await (const line of rl) {
    const trimmed = line.trim()
    if (!trimmed) continue
    try {
      const msg = JSON.parse(trimmed) as JsonRpcRequest
      const response = await handleMcpMessage(msg, baseUrl)
      if (response) {
        process.stdout.write(JSON.stringify(response) + '\n')
      }
    } catch (e) {
      const errResp: JsonRpcResponse = {
        jsonrpc: '2.0',
        id: null,
        error: { code: -32700, message: e instanceof Error ? e.message : 'Parse error' },
      }
      process.stdout.write(JSON.stringify(errResp) + '\n')
    }
  }
}
