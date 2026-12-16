export interface RawOpportunity {
  readonly externalId?: string
  readonly source: 'url-fetch' | 'greenhouse' | 'lever' | 'ashby' | 'workable' | 'recruitee' | 'rss' | 'manual'
  readonly url: string
  readonly title: string
  readonly company?: string
  readonly location?: string
  readonly publishedAt?: string
  readonly description: string
}

export type OpportunityUserDecision = 'new' | 'seen' | 'interested' | 'dismissed'

/**
 * @deprecated O1 type — conflates OpportunityPosting, MarketModel evaluation, and
 * UserOpportunityDecision into a single record. Use the O2.2 types from
 * market-catalog.ts (Opportunity, OpportunityPosting, MarketModelRecord,
 * UserOpportunityDecision) instead.
 * Retained for existing web routes and MemoryOpportunityRepository consumers.
 */
export interface StoredOpportunity {
  readonly id: string
  readonly raw: RawOpportunity
  // Market observation: when a source first/last reported this posting, and whether it's still listed there.
  readonly firstSeenAt: string
  readonly lastSeenAt: string
  readonly active: boolean
  // Assessment snapshot: which knowledge produced this evaluation, so a later re-run under different K* is traceable.
  readonly evaluation: import('./opportunity.js').OpportunityEvaluation
  readonly evaluatedAt: string
  readonly knowledgeVersion: string
  // User state
  readonly userDecision: OpportunityUserDecision
  readonly userFeedbackReason?: string
  readonly createdAt: string
  readonly updatedAt: string
}

export function hashOpportunityKey(raw: RawOpportunity): string {
  if (raw.externalId && raw.company) {
    return `opp-${raw.company.toLowerCase().replace(/[^a-z0-9]/g, '')}-${raw.externalId}`
  }
  const cleanUrl = raw.url.split('?')[0]!.toLowerCase().replace(/^https?:\/\//, '').replace(/\/$/, '')
  return `opp-hash-${cleanUrl.replace(/[^a-z0-9]/g, '_')}`
}

export interface OpportunitySourceInput {
  readonly url: string
}

export interface OpportunitySource {
  fetch(input: OpportunitySourceInput): Promise<RawOpportunity>
}

// ---- SSRF Protection Guard --------------------------------------------------

export interface SafeFetchOptions {
  readonly maxRedirects?: number
  readonly maxSizeBytes?: number
  readonly timeoutMs?: number
}

const PRIVATE_IP_PATTERNS = [
  /^localhost$/i,
  /^127\.\d+\.\d+\.\d+$/,
  /^10\.\d+\.\d+\.\d+$/,
  /^172\.(1[6-9]|2\d|3[01])\.\d+\.\d+$/,
  /^192\.168\.\d+\.\d+$/,
  /^169\.254\.\d+\.\d+$/, // Link-local / Cloud metadata API
  /^::1$/,
  /^fe80:/i,
]

export function validateSafeUrl(urlStr: string): URL {
  let parsed: URL
  try {
    parsed = new URL(urlStr)
  } catch {
    throw new Error(`Invalid URL format: "${urlStr}"`)
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`Forbidden protocol: "${parsed.protocol}". Only http and https are allowed.`)
  }

  const hostname = parsed.hostname
  if (PRIVATE_IP_PATTERNS.some(pattern => pattern.test(hostname))) {
    throw new Error(`Security Violation (SSRF): Access to private/internal network host "${hostname}" is forbidden.`)
  }

  return parsed
}

export async function fetchSafeContent(urlStr: string, options: SafeFetchOptions = {}): Promise<{ finalUrl: string; html: string }> {
  const targetUrl = validateSafeUrl(urlStr)
  const maxSizeBytes = options.maxSizeBytes ?? 2 * 1024 * 1024 // 2MB
  const timeoutMs = options.timeoutMs ?? 10000 // 10s

  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), timeoutMs)

  try {
    const response = await fetch(targetUrl.href, {
      signal: controller.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36 Provena/1.0',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'en-US,en;q=0.9,es;q=0.8',
      },
    })

    if (!response.ok) {
      throw new Error(`HTTP Error ${response.status}: ${response.statusText} fetching URL "${urlStr}"`)
    }

    const contentType = response.headers.get('content-type') || ''
    if (
      !contentType.includes('text/html') &&
      !contentType.includes('application/xhtml') &&
      !contentType.includes('text/plain') &&
      !contentType.includes('json') &&
      !contentType.includes('xml') &&
      !contentType.includes('rss') &&
      !contentType.includes('atom')
    ) {
      throw new Error(`Unsupported content type "${contentType}". Expected HTML/text/JSON/XML.`)
    }

    const reader = response.body?.getReader()
    if (!reader) {
      const text = await response.text()
      return { finalUrl: response.url || targetUrl.href, html: text }
    }

    let receivedBytes = 0
    const chunks: Uint8Array[] = []

    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      if (value) {
        receivedBytes += value.length
        if (receivedBytes > maxSizeBytes) {
          controller.abort()
          throw new Error(`Response size limit exceeded (${maxSizeBytes} bytes).`)
        }
        chunks.push(value)
      }
    }

    const totalBuffer = new Uint8Array(receivedBytes)
    let offset = 0
    for (const chunk of chunks) {
      totalBuffer.set(chunk, offset)
      offset += chunk.length
    }

    const decoder = new TextDecoder('utf-8')
    const html = decoder.decode(totalBuffer)
    return { finalUrl: response.url || targetUrl.href, html }
  } finally {
    clearTimeout(timer)
  }
}

// ---- Document Extractor (JSON-LD + OpenGraph + Clean HTML Fallback) -----------

export function extractJobFromHtml(url: string, html: string): RawOpportunity {
  // Strategy 1: JSON-LD schema.org/JobPosting
  const jsonLdMatches = html.match(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)
  if (jsonLdMatches) {
    for (const tag of jsonLdMatches) {
      const contentMatch = tag.match(/<script\b[^>]*>([\s\S]*?)<\/script>/i)
      if (contentMatch && contentMatch[1]) {
        try {
          const parsed = JSON.parse(contentMatch[1].trim())
          const item = Array.isArray(parsed)
            ? parsed.find(i => i && (i['@type'] === 'JobPosting' || i['@type']?.includes?.('JobPosting')))
            : (parsed && (parsed['@type'] === 'JobPosting' || parsed['@type']?.includes?.('JobPosting')) ? parsed : (parsed['@graph'] ? parsed['@graph'].find((i: any) => i['@type'] === 'JobPosting') : null))

          if (item && item.title && (item.description || item.responsibilities)) {
            const rawDesc = decodeHtmlEntities(String(item.description || item.responsibilities || ''))
            const cleanDesc = stripHtmlTags(rawDesc)
            const locObj = Array.isArray(item.jobLocation) ? item.jobLocation[0] : item.jobLocation
            const location = typeof locObj === 'string'
              ? locObj
              : locObj?.address?.addressLocality || locObj?.address?.addressRegion || (item.jobLocationType === 'TELECOMMUTE' ? 'Remote' : undefined)
            return {
              externalId: item.identifier?.value || undefined,
              source: 'url-fetch',
              url,
              title: decodeHtmlEntities(String(item.title)).trim(),
              company: typeof item.hiringOrganization === 'string' ? item.hiringOrganization : item.hiringOrganization?.name || undefined,
              location,
              publishedAt: item.datePosted || undefined,
              description: cleanDesc,
            }
          }
        } catch {
          // Ignore invalid JSON-LD blocks and continue to fallback
        }
      }
    }
  }

  // Strategy 2: OpenGraph & HTML Title metadata
  const titleMatch = html.match(/<meta\b[^>]*property=["']og:title["'][^>]*content=["']([^"']+)["']/i) ||
                     html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)
  const titleRaw = titleMatch && titleMatch[1] ? titleMatch[1].trim() : 'Job Opportunity'
  const title = decodeHtmlEntities(titleRaw)

  const siteNameMatch = html.match(/<meta\b[^>]*property=["']og:site_name["'][^>]*content=["']([^"']+)["']/i)
  const companyRaw = siteNameMatch && siteNameMatch[1] ? siteNameMatch[1].trim() : undefined
  const company = companyRaw ? decodeHtmlEntities(companyRaw) : undefined

  // Strategy 3: Clean Body Extraction (Strip script, style, nav, header, footer)
  const cleanedBody = cleanHtmlBody(html)

  return {
    source: 'url-fetch',
    url,
    title,
    company,
    description: cleanedBody,
  }
}

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
}

function stripHtmlTags(htmlStr: string): string {
  return htmlStr
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/p>/gi, '\n\n')
    .replace(/<\/li>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

function cleanHtmlBody(html: string): string {
  let bodyHtml = html
  const bodyMatch = html.match(/<body\b[^>]*>([\s\S]*?)<\/body>/i)
  if (bodyMatch && bodyMatch[1]) {
    bodyHtml = bodyMatch[1]
  }

  // Remove nav, header, footer, script, style, noscript, iframe
  bodyHtml = bodyHtml
    .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
    .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
    .replace(/<noscript\b[^>]*>[\s\S]*?<\/noscript>/gi, '')
    .replace(/<iframe\b[^>]*>[\s\S]*?<\/iframe>/gi, '')
    .replace(/<header\b[^>]*>[\s\S]*?<\/header>/gi, '')
    .replace(/<footer\b[^>]*>[\s\S]*?<\/footer>/gi, '')
    .replace(/<nav\b[^>]*>[\s\S]*?<\/nav>/gi, '')

  const text = stripHtmlTags(bodyHtml)
  return text.split('\n').map(line => line.trim()).filter(Boolean).join('\n')
}

// ---- UrlOpportunitySource Concrete Class -------------------------------------

export class UrlOpportunitySource implements OpportunitySource {
  private readonly options: SafeFetchOptions

  constructor(options: SafeFetchOptions = {}) {
    this.options = options
  }

  async fetch(input: OpportunitySourceInput): Promise<RawOpportunity> {
    const { finalUrl, html } = await fetchSafeContent(input.url, this.options)
    return extractJobFromHtml(finalUrl, html)
  }
}

// ---- GreenhousePublicSource Concrete Class ---------------------------------

export interface GreenhouseJobItem {
  id: number
  internal_job_id: number
  title: string
  location?: { name?: string }
  absolute_url: string
  updated_at: string
  content?: string
}

export class GreenhousePublicSource implements OpportunitySource {
  private readonly boardToken: string
  private readonly options: SafeFetchOptions

  constructor(boardToken: string, options: SafeFetchOptions = {}) {
    this.boardToken = boardToken
    this.options = options
  }

  async fetch(input: OpportunitySourceInput): Promise<RawOpportunity> {
    const url = input.url.includes('boards-api.greenhouse.io')
      ? input.url
      : `https://boards-api.greenhouse.io/v1/boards/${this.boardToken}/jobs/${input.url}?content=true`

    const { html } = await fetchSafeContent(url, this.options)
    const data = JSON.parse(html) as GreenhouseJobItem

    return {
      externalId: String(data.id),
      source: 'greenhouse',
      url: data.absolute_url || url,
      title: data.title,
      company: this.boardToken,
      location: data.location?.name || undefined,
      publishedAt: data.updated_at || undefined,
      description: stripHtmlTags(data.content || ''),
    }
  }

  async fetchAllBoardJobs(): Promise<RawOpportunity[]> {
    const listUrl = `https://boards-api.greenhouse.io/v1/boards/${this.boardToken}/jobs?content=true`
    const { html } = await fetchSafeContent(listUrl, this.options)
    const data = JSON.parse(html) as { jobs: GreenhouseJobItem[] }

    if (!data.jobs || !Array.isArray(data.jobs)) {
      return []
    }

    return data.jobs.map(job => ({
      externalId: String(job.id),
      source: 'greenhouse' as const,
      url: job.absolute_url || `https://boards.greenhouse.io/${this.boardToken}/jobs/${job.id}`,
      title: job.title,
      company: this.boardToken,
      location: job.location?.name || undefined,
      publishedAt: job.updated_at || undefined,
      description: stripHtmlTags(job.content || ''),
    }))
  }
}

// ---- AshbyPublicSource Concrete Class --------------------------------------

export interface AshbyJobItem {
  id: string
  title: string
  location?: string
  department?: string
  team?: string
  jobUrl?: string
  applyUrl?: string
  publishedAt?: string
  descriptionHtml?: string
  descriptionPlain?: string
}

export class AshbyPublicSource implements OpportunitySource {
  private readonly boardToken: string
  private readonly options: SafeFetchOptions

  constructor(boardToken: string, options: SafeFetchOptions = {}) {
    this.boardToken = boardToken
    this.options = options
  }

  async fetch(input: OpportunitySourceInput): Promise<RawOpportunity> {
    const all = await this.fetchAllBoardJobs()
    const match = all.find(j => j.externalId === input.url || j.url === input.url)
    if (!match) {
      throw new Error(`Ashby job not found in board "${this.boardToken}": ${input.url}`)
    }
    return match
  }

  async fetchAllBoardJobs(): Promise<RawOpportunity[]> {
    const listUrl = `https://api.ashbyhq.com/posting-api/job-board/${encodeURIComponent(this.boardToken)}?includeCompensation=true`
    const { html } = await fetchSafeContent(listUrl, this.options)
    const data = JSON.parse(html) as { jobs?: AshbyJobItem[] }

    if (!data.jobs || !Array.isArray(data.jobs)) {
      return []
    }

    return data.jobs.map(job => ({
      externalId: String(job.id),
      source: 'ashby' as const,
      url: job.jobUrl || job.applyUrl || `https://jobs.ashbyhq.com/${this.boardToken}/${job.id}`,
      title: job.title,
      company: this.boardToken,
      location: job.location || undefined,
      publishedAt: job.publishedAt || undefined,
      description: job.descriptionPlain || stripHtmlTags(decodeHtmlEntities(job.descriptionHtml || '')),
    }))
  }
}

// ---- LeverPublicSource Concrete Class --------------------------------------

export interface LeverJobItem {
  id: string
  text: string
  hostedUrl?: string
  applyUrl?: string
  createdAt?: number
  categories?: {
    location?: string
    department?: string
    team?: string
    commitment?: string
  }
  description?: string
  descriptionPlain?: string
  lists?: Array<{ text?: string; content?: string }>
  additional?: string
  additionalPlain?: string
}

export class LeverPublicSource implements OpportunitySource {
  private readonly boardToken: string
  private readonly options: SafeFetchOptions

  constructor(boardToken: string, options: SafeFetchOptions = {}) {
    this.boardToken = boardToken
    this.options = options
  }

  async fetch(input: OpportunitySourceInput): Promise<RawOpportunity> {
    const url = input.url.includes('api.lever.co')
      ? input.url
      : `https://api.lever.co/v0/postings/${encodeURIComponent(this.boardToken)}/${encodeURIComponent(input.url)}?mode=json`
    const { html } = await fetchSafeContent(url, this.options)
    const job = JSON.parse(html) as LeverJobItem
    return this.mapJob(job)
  }

  async fetchAllBoardJobs(): Promise<RawOpportunity[]> {
    const listUrl = `https://api.lever.co/v0/postings/${encodeURIComponent(this.boardToken)}?mode=json`
    const { html } = await fetchSafeContent(listUrl, this.options)
    const data = JSON.parse(html) as LeverJobItem[]

    if (!Array.isArray(data)) {
      return []
    }

    return data.map(job => this.mapJob(job))
  }

  private mapJob(job: LeverJobItem): RawOpportunity {
    const parts: string[] = []
    const main = job.descriptionPlain || stripHtmlTags(decodeHtmlEntities(job.description || ''))
    if (main) parts.push(main)
    if (Array.isArray(job.lists)) {
      for (const l of job.lists) {
        const section = [l.text, stripHtmlTags(decodeHtmlEntities(l.content || ''))].filter(Boolean).join('\n')
        if (section) parts.push(section)
      }
    }
    const extra = job.additionalPlain || stripHtmlTags(decodeHtmlEntities(job.additional || ''))
    if (extra) parts.push(extra)

    return {
      externalId: String(job.id),
      source: 'lever' as const,
      url: job.hostedUrl || job.applyUrl || `https://jobs.lever.co/${this.boardToken}/${job.id}`,
      title: job.text,
      company: this.boardToken,
      location: job.categories?.location || undefined,
      publishedAt: typeof job.createdAt === 'number' ? new Date(job.createdAt).toISOString() : undefined,
      description: parts.join('\n\n').trim(),
    }
  }
}

// ---- WorkablePublicSource (Workable Public Widget API) ---------------------

interface WorkableJobItem {
  title: string
  shortcode: string
  url?: string
  application_url?: string
  city?: string
  state?: string
  country?: string
  telecommuting?: boolean
  published_on?: string
  description?: string
  requirements?: string
  benefits?: string
}

export class WorkablePublicSource implements OpportunitySource {
  private readonly boardToken: string
  private readonly options: SafeFetchOptions

  constructor(boardToken: string, options: SafeFetchOptions = {}) {
    this.boardToken = boardToken.trim()
    this.options = options
  }

  async fetch(input: OpportunitySourceInput): Promise<RawOpportunity> {
    const jobs = await this.fetchAllBoardJobs()
    const match = jobs.find(j => j.url === input.url || (j.externalId && input.url.includes(j.externalId)))
    if (!match) {
      throw new Error(`Workable job not found on board "${this.boardToken}" for URL: ${input.url}`)
    }
    return match
  }

  async fetchAllBoardJobs(): Promise<RawOpportunity[]> {
    const listUrl = `https://apply.workable.com/api/v1/widget/accounts/${encodeURIComponent(this.boardToken)}?details=true`
    const { html } = await fetchSafeContent(listUrl, this.options)
    const data = JSON.parse(html) as { jobs?: WorkableJobItem[] }

    if (!data.jobs || !Array.isArray(data.jobs)) {
      return []
    }

    return data.jobs.map(job => this.mapJob(job))
  }

  private mapJob(job: WorkableJobItem): RawOpportunity {
    const parts = [job.description, job.requirements, job.benefits]
      .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
      .map(s => stripHtmlTags(decodeHtmlEntities(s)))
      .filter(Boolean)

    const locParts = [job.city, job.state, job.country].filter(Boolean)
    const location = locParts.length > 0
      ? (job.telecommuting ? `${locParts.join(', ')} (Remote)` : locParts.join(', '))
      : (job.telecommuting ? 'Remote' : undefined)

    return {
      externalId: String(job.shortcode),
      source: 'workable' as const,
      url: job.url || job.application_url || `https://apply.workable.com/${this.boardToken}/j/${job.shortcode}/`,
      title: job.title,
      company: this.boardToken,
      location,
      publishedAt: job.published_on,
      description: parts.join('\n\n').trim(),
    }
  }
}

// ---- RecruiteePublicSource (Recruitee Public Offers API) -------------------

interface RecruiteeOfferItem {
  id: number | string
  slug?: string
  title: string
  description?: string
  requirements?: string
  careers_url?: string
  location?: string
  city?: string
  country?: string
  remote?: boolean
  created_at?: string
}

export class RecruiteePublicSource implements OpportunitySource {
  private readonly boardToken: string
  private readonly options: SafeFetchOptions

  constructor(boardToken: string, options: SafeFetchOptions = {}) {
    this.boardToken = boardToken.trim()
    this.options = options
  }

  async fetch(input: OpportunitySourceInput): Promise<RawOpportunity> {
    const jobs = await this.fetchAllBoardJobs()
    const match = jobs.find(j => j.url === input.url || (j.externalId && input.url.includes(j.externalId)))
    if (!match) {
      throw new Error(`Recruitee offer not found on board "${this.boardToken}" for URL: ${input.url}`)
    }
    return match
  }

  async fetchAllBoardJobs(): Promise<RawOpportunity[]> {
    const listUrl = `https://${encodeURIComponent(this.boardToken)}.recruitee.com/api/offers/`
    const { html } = await fetchSafeContent(listUrl, this.options)
    const data = JSON.parse(html) as { offers?: RecruiteeOfferItem[] }

    if (!data.offers || !Array.isArray(data.offers)) {
      return []
    }

    return data.offers.map(offer => this.mapOffer(offer))
  }

  private mapOffer(offer: RecruiteeOfferItem): RawOpportunity {
    const parts = [offer.description, offer.requirements]
      .filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
      .map(s => stripHtmlTags(decodeHtmlEntities(s)))
      .filter(Boolean)

    const location = offer.location
      || [offer.city, offer.country].filter(Boolean).join(', ')
      || (offer.remote ? 'Remote' : undefined)

    return {
      externalId: String(offer.id),
      source: 'recruitee' as const,
      url: offer.careers_url || `https://${this.boardToken}.recruitee.com/o/${offer.slug || offer.id}`,
      title: offer.title,
      company: this.boardToken,
      location: location || undefined,
      publishedAt: offer.created_at,
      description: parts.join('\n\n').trim(),
    }
  }
}

// ---- RssFeedSource (Generic RSS 2.0 & Atom Job Feeds) ----------------------

function extractXmlTag(block: string, tagName: string): string | undefined {
  const re = new RegExp(`<${tagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${tagName}>`, 'i')
  const m = block.match(re)
  if (!m || !m[1]) return undefined
  const raw = m[1].trim()
  const cdata = raw.match(/^<!\[CDATA\[([\s\S]*?)\]\]>$/)
  return (cdata ? cdata[1]! : raw).trim()
}

function extractAtomLink(block: string): string | undefined {
  const hrefMatch = block.match(/<link[^>]*\shref=["']([^"']+)["'][^>]*\/?>/i)
  if (hrefMatch?.[1]) return decodeHtmlEntities(hrefMatch[1].trim())
  return extractXmlTag(block, 'link')
}

export class RssFeedSource implements OpportunitySource {
  private readonly feedUrl: string
  private readonly feedSlug: string
  private readonly options: SafeFetchOptions

  constructor(feedUrl: string, options: SafeFetchOptions = {}) {
    this.feedUrl = feedUrl.trim()
    this.options = options
    try {
      const u = new URL(this.feedUrl)
      this.feedSlug = u.hostname.replace(/^www\./, '')
    } catch {
      this.feedSlug = 'rss-feed'
    }
  }

  async fetch(input: OpportunitySourceInput): Promise<RawOpportunity> {
    const jobs = await this.fetchAllBoardJobs()
    const match = jobs.find(j => j.url === input.url)
    if (!match) {
      throw new Error(`RSS item not found in feed "${this.feedUrl}" for URL: ${input.url}`)
    }
    return match
  }

  async fetchAllBoardJobs(): Promise<RawOpportunity[]> {
    const { html: xml } = await fetchSafeContent(this.feedUrl, this.options)
    const items: RawOpportunity[] = []

    const rssBlocks = [...xml.matchAll(/<item(?:\s[^>]*)?>([\s\S]*?)<\/item>/gi)]
    if (rssBlocks.length > 0) {
      for (const m of rssBlocks) {
        const block = m[1] ?? ''
        const title = stripHtmlTags(decodeHtmlEntities(extractXmlTag(block, 'title') ?? '')).trim()
        const link = decodeHtmlEntities(extractXmlTag(block, 'link') ?? '').trim()
        const guid = extractXmlTag(block, 'guid') ?? link
        const descRaw = extractXmlTag(block, 'content:encoded') ?? extractXmlTag(block, 'description') ?? ''
        const description = stripHtmlTags(decodeHtmlEntities(descRaw)).trim()
        const pubDate = extractXmlTag(block, 'pubDate')
        if (!title || !link) continue
        items.push({
          externalId: guid || link,
          source: 'rss' as const,
          url: link,
          title,
          company: this.feedSlug,
          publishedAt: pubDate,
          description: description || title,
        })
      }
      return items
    }

    const atomBlocks = [...xml.matchAll(/<entry(?:\s[^>]*)?>([\s\S]*?)<\/entry>/gi)]
    for (const m of atomBlocks) {
      const block = m[1] ?? ''
      const title = stripHtmlTags(decodeHtmlEntities(extractXmlTag(block, 'title') ?? '')).trim()
      const link = extractAtomLink(block) ?? ''
      const id = extractXmlTag(block, 'id') ?? link
      const descRaw = extractXmlTag(block, 'content') ?? extractXmlTag(block, 'summary') ?? ''
      const description = stripHtmlTags(decodeHtmlEntities(descRaw)).trim()
      const updated = extractXmlTag(block, 'updated') ?? extractXmlTag(block, 'published')
      if (!title || !link) continue
      items.push({
        externalId: id || link,
        source: 'rss' as const,
        url: link,
        title,
        company: this.feedSlug,
        publishedAt: updated,
        description: description || title,
      })
    }

    return items
  }
}

// ---- Multi-Provider Board Detection & Factory ------------------------------

export type JobBoardProvider = 'greenhouse' | 'ashby' | 'lever' | 'workable' | 'recruitee' | 'rss'

export interface ParsedJobBoard {
  readonly provider: JobBoardProvider
  readonly boardToken: string
  readonly canonicalUrl: string
}

function slugifyRssUrl(feedUrl: string): string {
  try {
    const u = new URL(feedUrl)
    const host = u.hostname.replace(/^www\./, '').toLowerCase()
    const path = u.pathname.replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '').toLowerCase()
    return path ? `${host}-${path}`.slice(0, 64) : host
  } catch {
    return 'rss-feed'
  }
}

export function parseJobBoardInput(rawInput: string, explicitProvider?: JobBoardProvider): ParsedJobBoard {
  const trimmed = rawInput.trim()
  if (!trimmed) {
    throw new Error('Board URL or token is required')
  }

  // Explicit RSS shorthand: "rss:https://example.com/jobs.xml"
  if (/^rss:https?:\/\//i.test(trimmed)) {
    const feedUrl = trimmed.slice(4).trim()
    return { provider: 'rss', boardToken: slugifyRssUrl(feedUrl), canonicalUrl: feedUrl }
  }

  // Explicit prefix shorthand: "ashby:anthropic", "lever:linear", "workable:acme", "recruitee:acme"
  const prefixMatch = trimmed.match(/^(greenhouse|ashby|lever|workable|recruitee):([a-zA-Z0-9._-]+)$/i)
  if (prefixMatch && prefixMatch[1] && prefixMatch[2]) {
    const provider = (explicitProvider ?? prefixMatch[1].toLowerCase()) as JobBoardProvider
    return buildParsedBoard(provider, prefixMatch[2])
  }

  // URL detection
  if (/^https?:\/\//i.test(trimmed)) {
    if (explicitProvider === 'rss') {
      return { provider: 'rss', boardToken: slugifyRssUrl(trimmed), canonicalUrl: trimmed }
    }
    const parsed = new URL(trimmed)
    const host = parsed.hostname.toLowerCase()
    const segments = parsed.pathname.split('/').filter(Boolean)
    if (host.includes('ashbyhq.com')) {
      const token = segments[0]
      if (!token) throw new Error(`Could not extract Ashby board token from URL: ${trimmed}`)
      return buildParsedBoard(explicitProvider ?? 'ashby', token)
    }
    if (host.includes('lever.co')) {
      const token = host.startsWith('api.') ? segments[2] : segments[0]
      if (!token) throw new Error(`Could not extract Lever board token from URL: ${trimmed}`)
      return buildParsedBoard(explicitProvider ?? 'lever', token)
    }
    if (host.includes('greenhouse.io')) {
      const token = host.includes('boards-api') ? segments[2] : segments[0]
      if (!token) throw new Error(`Could not extract Greenhouse board token from URL: ${trimmed}`)
      return buildParsedBoard(explicitProvider ?? 'greenhouse', token)
    }
    if (host.includes('workable.com')) {
      const token = segments[0] === 'api' ? segments[4] : segments[0]
      if (!token) throw new Error(`Could not extract Workable board token from URL: ${trimmed}`)
      return buildParsedBoard(explicitProvider ?? 'workable', token)
    }
    if (host.endsWith('.recruitee.com')) {
      const token = host.replace(/\.recruitee\.com$/, '')
      if (!token) throw new Error(`Could not extract Recruitee subdomain from URL: ${trimmed}`)
      return buildParsedBoard(explicitProvider ?? 'recruitee', token)
    }
    if (/\.(xml|rss|atom)$/i.test(parsed.pathname) || /\/(rss|feed|atom)(\/|$)/i.test(parsed.pathname)) {
      return { provider: 'rss', boardToken: slugifyRssUrl(trimmed), canonicalUrl: trimmed }
    }
    const fallbackToken = segments[segments.length - 1]
    if (!fallbackToken) throw new Error(`Could not extract board token from URL: ${trimmed}`)
    return buildParsedBoard(explicitProvider ?? 'greenhouse', fallbackToken)
  }

  return buildParsedBoard(explicitProvider ?? 'greenhouse', trimmed)
}

function buildParsedBoard(provider: JobBoardProvider, boardToken: string): ParsedJobBoard {
  const clean = boardToken.trim()
  const canonicalUrl = provider === 'ashby'
    ? `https://jobs.ashbyhq.com/${clean}`
    : provider === 'lever'
      ? `https://jobs.lever.co/${clean}`
      : provider === 'workable'
        ? `https://apply.workable.com/${clean}/`
        : provider === 'recruitee'
          ? `https://${clean}.recruitee.com/`
          : provider === 'rss'
            ? clean
            : `https://boards.greenhouse.io/${clean}`
  return { provider, boardToken: clean, canonicalUrl }
}

export interface BoardOpportunitySource extends OpportunitySource {
  fetchAllBoardJobs(): Promise<RawOpportunity[]>
}

export function createBoardSource(
  provider: JobBoardProvider,
  boardTokenOrUrl: string,
  options: SafeFetchOptions = {},
): BoardOpportunitySource {
  if (provider === 'ashby') return new AshbyPublicSource(boardTokenOrUrl, options)
  if (provider === 'lever') return new LeverPublicSource(boardTokenOrUrl, options)
  if (provider === 'workable') return new WorkablePublicSource(boardTokenOrUrl, options)
  if (provider === 'recruitee') return new RecruiteePublicSource(boardTokenOrUrl, options)
  if (provider === 'rss') return new RssFeedSource(boardTokenOrUrl, options)
  return new GreenhousePublicSource(boardTokenOrUrl, options)
}

// ---- OpportunityRepository (Durable Opportunity Memory) --------------------
//
// The Greenhouse/URL sources and the K* evaluators never talk to storage
// directly — they hand a StoredOpportunity to this contract. Swapping KV for
// SQLite/D1 later only means writing a new implementation of this interface.

/**
 * @deprecated O1 repository — operates on the monolithic StoredOpportunity.
 * Will be replaced by separate repositories for Opportunity, OpportunityPosting,
 * MarketModelRecord, and UserOpportunityDecision in O2.4+.
 */
export interface OpportunityRepository {
  findById(id: string): Promise<StoredOpportunity | null>
  findByDedupeKey(key: string): Promise<StoredOpportunity | null>
  list(): Promise<StoredOpportunity[]>
  save(opportunity: StoredOpportunity): Promise<void>
  // Bulk write for reconcileBoardSync results — avoids N read-modify-write
  // round trips against a single-blob store when a sync touches many items.
  saveMany(opportunities: readonly StoredOpportunity[]): Promise<void>
  updateDecision(id: string, decision: OpportunityUserDecision): Promise<void>
}

// ponytail: id and dedupeKey are the same value today (both = hashOpportunityKey(raw)).
// findByDedupeKey exists as its own contract method so a future surrogate id
// (e.g. a KV-generated key) doesn't require an interface change.
export class MemoryOpportunityRepository implements OpportunityRepository {
  private readonly byId = new Map<string, StoredOpportunity>()

  async findById(id: string): Promise<StoredOpportunity | null> {
    return this.byId.get(id) ?? null
  }

  async findByDedupeKey(key: string): Promise<StoredOpportunity | null> {
    return this.findById(key)
  }

  async list(): Promise<StoredOpportunity[]> {
    return [...this.byId.values()]
  }

  async save(opportunity: StoredOpportunity): Promise<void> {
    this.byId.set(opportunity.id, opportunity)
  }

  async saveMany(opportunities: readonly StoredOpportunity[]): Promise<void> {
    for (const o of opportunities) this.byId.set(o.id, o)
  }

  async updateDecision(id: string, decision: OpportunityUserDecision): Promise<void> {
    const existing = this.byId.get(id)
    if (!existing) return
    this.byId.set(id, { ...existing, userDecision: decision, updatedAt: new Date().toISOString() })
  }
}

// ---- Sync reconciliation ----------------------------------------------------
//
// Turns a source's current listing into a diff against remembered market
// state: new postings get evaluated and added, postings seen again get
// lastSeenAt bumped, and postings that disappeared from the source are
// marked inactive — never deleted, so a user decision (e.g. "applied")
// survives the position closing.

export function reconcileBoardSync(
  existing: readonly StoredOpportunity[],
  fetchedRaw: readonly RawOpportunity[],
  isInScope: (raw: RawOpportunity) => boolean,
  evaluate: (raw: RawOpportunity) => { evaluation: import('./opportunity.js').OpportunityEvaluation; knowledgeVersion: string },
  now: string
): { opportunities: StoredOpportunity[]; newlyAddedCount: number } {
  const byId = new Map(existing.map(o => [o.id, o]))
  const fetchedIds = new Set<string>()
  const newlyAdded: StoredOpportunity[] = []

  for (const raw of fetchedRaw) {
    const id = hashOpportunityKey(raw)
    fetchedIds.add(id)
    const current = byId.get(id)
    if (current) {
      byId.set(id, { ...current, raw, lastSeenAt: now, active: true, updatedAt: now })
    } else {
      const { evaluation, knowledgeVersion } = evaluate(raw)
      const stored: StoredOpportunity = {
        id,
        raw,
        firstSeenAt: now,
        lastSeenAt: now,
        active: true,
        evaluation,
        evaluatedAt: now,
        knowledgeVersion,
        userDecision: 'new',
        createdAt: now,
        updatedAt: now,
      }
      byId.set(id, stored)
      newlyAdded.push(stored)
    }
  }

  for (const [id, o] of byId) {
    if (o.active && isInScope(o.raw) && !fetchedIds.has(id)) {
      byId.set(id, { ...o, active: false, updatedAt: now })
    }
  }

  const rest = existing.map(o => byId.get(o.id)!).filter(o => !newlyAdded.includes(o))
  return { opportunities: [...newlyAdded, ...rest], newlyAddedCount: newlyAdded.length }
}

