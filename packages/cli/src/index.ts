#!/usr/bin/env -S node --import tsx
import { access, writeFile, mkdir, readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { createInterface } from 'node:readline/promises'
import { stdin as input, stdout as output } from 'node:process'
import yaml from 'js-yaml'
import { LinkedInImporter } from '@provena/linkedin-import'
import {
  cvProjector,
  validate,
  formatValidationErrors,
  recruiterProjector,
  applicationKitProjector,
  UrlOpportunitySource,
  composeKnowledge,
  PROMOTED_OPERATIONAL_KNOWLEDGE,
  DeclarativeMarketRecognizer,
  resolveRequirements,
  evaluateSufficiency,
  projectProfessionalFit,
  assessPreferences,
  projectPersonalFit,
  computeRecognitionCoverage,
  applyPolicy,
  evaluateOpportunity,
} from '@provena/core'
import { jsonResumeProjector, jsonResumeRenderer } from '@provena/jsonresume'
import { linkedInProjector, linkedInRenderer } from '@provena/linkedin'
import { YamlWorkspaceLoader, YamlWorkspaceWriter, merge } from '@provena/yaml'
import { MarkdownResumeRenderer, RecruiterBriefRenderer, ApplicationKitRenderer } from '@provena/markdown'
import { HtmlResumeRenderer } from '@provena/html'
import { cmdInit } from './init.js'
import { startServer } from './serve.js'
import { startMcpServer } from './mcp.js'
import { runLandingReview, runLandingAccept } from './commands/landing.js'
import type { Profile } from '@provena/core'

async function cmdImportLinkedin(
  zipPath: string,
  workspacePath: string,
  opts: { fresh: boolean },
): Promise<void> {
  const importer = new LinkedInImporter()
  const imported = await importer.read(zipPath)

  const workspaceExists = await access(join(workspacePath, 'provena.yaml')).then(() => true).catch(() => false)

  let profile: Profile

  if (workspaceExists && opts.fresh) {
    err(`Workspace at "${workspacePath}" already exists. Use --fresh only on empty workspaces.`)
  }

  if (workspaceExists && !opts.fresh) {
    const loader = new YamlWorkspaceLoader()
    const loaded = await loader.load(workspacePath)
    profile = merge(imported, loaded.profile)
  } else {
    profile = {
      identity: {
        person: imported.identity?.person ?? { name: 'Imported', urls: {} },
        experienceIds: imported.experiences?.map((e) => e.id) ?? [],
        projectIds: imported.projects?.map((p) => p.id) ?? [],
        educationIds: imported.education?.map((e) => e.id) ?? [],
        publicationIds: imported.publications?.map((p) => p.id) ?? [],
        certificationIds: imported.certifications?.map((c) => c.id) ?? [],
        recommendationIds: imported.recommendations?.map((r) => r.id) ?? [],
        capabilityIds: imported.capabilities?.map((c) => c.id) ?? [],
      },
      experiences: imported.experiences ?? [],
      projects: imported.projects ?? [],
      education: imported.education ?? [],
      publications: imported.publications ?? [],
      certifications: imported.certifications ?? [],
      recommendations: imported.recommendations ?? [],
      capabilities: imported.capabilities ?? [],
      evidence: [],
    }
  }

  const errors = validate(profile)
  if (errors.length > 0) {
    err(`Validation failed:\n${formatValidationErrors(errors)}`)
  }

  const writer = new YamlWorkspaceWriter()
  await writer.write(workspacePath, profile)

  console.log(`✓ Imported from "${zipPath}" into "${workspacePath}"`)
}

interface FormatEntry {
  project: (profile: Profile) => unknown
  render: (model: unknown) => string
  ext: string
}

const FORMAT_REGISTRY: Record<string, FormatEntry> = {
  markdown: {
    project: (p) => cvProjector(p),
    render: (m) => new MarkdownResumeRenderer().render(m as never),
    ext: 'md',
  },
  jsonresume: {
    project: (p) => jsonResumeProjector.project(p),
    render: (m) => jsonResumeRenderer.render(m as never),
    ext: 'json',
  },
  html: {
    project: (p) => cvProjector(p),
    render: (m) => new HtmlResumeRenderer().render(m as never),
    ext: 'html',
  },
  linkedin: {
    project: (p) => linkedInProjector.project(p),
    render: (m) => linkedInRenderer.render(m as never),
    ext: 'linkedin.md',
  },
  recruiter: {
    project: (p) => recruiterProjector.project(p),
    render: (m) => new RecruiterBriefRenderer().render(m as never),
    ext: 'recruiter.md',
  },
  kit: {
    project: (p) => applicationKitProjector.project(p),
    render: (m) => new ApplicationKitRenderer().render(m as never),
    ext: 'kit.md',
  },
}

const [, , command, ...args] = process.argv

function help(stream: NodeJS.WriteStream = process.stdout): void {
  stream.write(`Provena — canonical professional identity

Usage:
  provena render <workspace> [options]
  provena validate <workspace> [--json]
  provena evaluate <workspace> (--jd <text> | --url <url>) [--json]
  provena init <workspace>
  provena add [<text>] [--workspace <path>]
  provena serve [--workspace <path>] [--port <number>]
  provena mcp [--url <baseUrl>]
  provena demo [options]
  provena import linkedin <export.zip> [options]
  provena --help

Commands:
  render    Generate output from a workspace
  validate  Check workspace integrity
  evaluate  Evaluate a job description or URL against a workspace (Protocol v1)
  init      Guided setup of a new workspace
  add       Capture something quickly
  serve     Start capture web interface
  mcp       Start stdio MCP server for AI agents (Claude, Codex, Antigravity)
  demo      See a sample profile rendered immediately
  import    Import data into a workspace from external sources

Options:
  --format <format>  Output format: ${formatsList()}
  --stdout           Write to stdout instead of file
  --json             Machine-readable JSON output (for agents & scripts)
  --workspace <path> Target workspace (default: .)
  --help             Show this message
`)
}

function formatsList(): string { return Object.keys(FORMAT_REGISTRY).join(' | ') }

function renderHelp(stream: NodeJS.WriteStream = process.stdout): void {
  stream.write(`Usage: provena render <workspace> [options]

Generate output from a workspace.

Arguments:
  workspace           Path to workspace directory

Options:
  --format <format>   Output format: ${formatsList()}
  --stdout            Write to stdout instead of file
  --help              Show this message

Examples:
  provena render .
  provena render profiles/valentin --format jsonresume
  provena render my-profile --stdout > resume.json
`)
}

function parseArgs(argv: string[]): { format: string; stdout: boolean; help: boolean; path?: string } {
  const result = { format: 'markdown', stdout: false, help: false, path: undefined as string | undefined }

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!
    if (arg === '--help') result.help = true
    else if (arg === '--stdout') result.stdout = true
    else if (arg === '--format') {
      const val = argv[++i]
      if (!val || val.startsWith('--')) {
        console.error(`Error: --format requires a value (${formatsList()})`)
        process.exit(2)
      }
      if (!(val in FORMAT_REGISTRY)) {
        console.error(`Error: unknown format "${val}". Use ${formatsList()}.`)
        process.exit(2)
      }
      result.format = val
    } else if (!arg.startsWith('--')) {
      result.path = arg
    }
  }

  return result
}

function err(msg: string, hint?: string): never {
  console.error(`Error: ${msg}`)
  if (hint) console.error(`\n${hint}`)
  console.error('\nRun `provena --help` for usage.')
  process.exit(1)
}

async function cmdRender(path: string, opts: { format: string; stdout: boolean }): Promise<void> {
  const entry = FORMAT_REGISTRY[opts.format]
  if (!entry) err(`Unknown format "${opts.format}". Use: ${formatsList()}`)

  const loader = new YamlWorkspaceLoader()
  const { profile } = await loader.load(path)
  const model = entry.project(profile)
  const output = entry.render(model)

  if (opts.stdout) {
    console.log(output)
  } else {
    const outPath = join(path, `resume.${entry.ext}`)
    await writeFile(outPath, output, 'utf-8')
    console.log(`Written: ${outPath}`)
  }
}

async function cmdValidate(path: string, opts: { json: boolean } = { json: false }): Promise<void> {
  const loader = new YamlWorkspaceLoader()
  await loader.load(path)
  if (opts.json) {
    console.log(JSON.stringify({ valid: true, workspace: path, errors: [] }))
  } else {
    console.log('✓ Workspace is valid')
  }
}

async function cmdEvaluate(
  path: string,
  opts: { jd?: string; url?: string; json: boolean },
): Promise<void> {
  const loader = new YamlWorkspaceLoader()
  const { profile } = await loader.load(path)

  let description = opts.jd?.trim() ?? ''
  let sourceMeta: { type: 'text' | 'url'; url?: string; title?: string; company?: string } = { type: 'text' }

  if (opts.url) {
    const raw = await new UrlOpportunitySource().fetch({ url: opts.url })
    description = raw.description
    sourceMeta = {
      type: 'url',
      url: raw.url,
      title: raw.title,
      company: raw.company,
    }
  }

  if (!description) {
    throw new Error('Provide either --jd <text> or --url <url>.')
  }

  const composedK = composeKnowledge(...PROMOTED_OPERATIONAL_KNOWLEDGE)
  const recognizer = new DeclarativeMarketRecognizer(composedK)
  const marketModel = recognizer.extractMarketRequirements(description)
  const resolved = resolveRequirements(marketModel, profile)
  const suffList = resolved.map(evaluateSufficiency)
  const professionalFit = projectProfessionalFit(suffList)
  const prefAssessments = assessPreferences(description, profile.preferenceSet)
  const personalFit = projectPersonalFit(prefAssessments)
  const recognitionCoverage = computeRecognitionCoverage(description, marketModel)
  const assessment = applyPolicy(professionalFit, personalFit, recognitionCoverage)
  const legacyEv = evaluateOpportunity(description, profile)

  const payload = {
    workspace: path,
    source: sourceMeta,
    verdict: assessment.recommendation,
    assessment,
    professionalFit,
    personalFit,
    recognitionCoverage,
    demonstrated: legacyEv.demonstrated,
    gaps: legacyEv.gaps,
    knowledgeVersion: composedK.version,
  }

  if (opts.json) {
    console.log(JSON.stringify(payload))
    return
  }

  console.log(`Verdict: ${payload.verdict}`)
  console.log(`Professional fit: ${professionalFit.score.toFixed(1)}/10`)
  console.log(`Personal fit: ${personalFit.score.toFixed(1)}/10`)
  if (legacyEv.demonstrated.length > 0) {
    console.log(`Demonstrated (${legacyEv.demonstrated.length}): ${legacyEv.demonstrated.map(d => d.capabilityName).slice(0, 6).join(', ')}`)
  }
  if (legacyEv.gaps.length > 0) {
    console.log(`Gaps (${legacyEv.gaps.length}): ${legacyEv.gaps.slice(0, 6).join(', ')}`)
  }
}

async function cmdAdd(path: string, text?: string): Promise<void> {
  const capturesDir = join(path, 'captures')
  await mkdir(capturesDir, { recursive: true })
  const inboxPath = join(capturesDir, 'inbox.yaml')

  let content: string
  if (text) {
    content = text
  } else {
    const rl = createInterface({ input, output })
    console.log('')
    content = (await rl.question('  ¿Qué ocurrió? ')).trim()
    rl.close()
    if (!content) {
      console.log('  Nothing captured.')
      return
    }
  }

  const capture = {
    id: `capture-${Date.now()}`,
    content,
    createdAt: new Date().toISOString().split('T')[0]!,
    status: 'pending',
  }

  const existing = await readFile(inboxPath, 'utf-8').then(
    (data) => yaml.load(data) as { inbox: unknown[] } | null,
    () => null,
  )
  const inbox = existing?.inbox ?? []
  inbox.push(capture)

  await writeFile(inboxPath, yaml.dump({ inbox }))
  console.log(`  ✓ Captured (${capture.id})`)
}

const DEMO_PROFILE: Profile = {
  identity: {
    person: { name: 'Alex Chen', title: 'Technical Lead', summary: 'Engineer focused on distributed systems and developer tooling.', urls: { github: 'https://github.com/alex', linkedin: 'https://linkedin.com/in/alex' } },
    experienceIds: ['exp-1'],
    projectIds: ['proj-1', 'proj-2'],
    educationIds: [],
    publicationIds: [],
    certificationIds: [],
    recommendationIds: [],
    capabilityIds: ['cap-1', 'cap-2', 'cap-3'],
  },
  experiences: [{
    id: 'exp-1', organization: 'Acme Corp', title: 'Technical Lead',
    start: '2022-03', summary: 'Led platform reliability initiatives.',
    achievements: ['Reduced p99 latency by 40%', 'Designed event-driven pipeline processing 1M+ events/day'],
    technologies: ['TypeScript', 'Rust', 'Kafka', 'PostgreSQL'],
    capabilityIds: ['cap-1', 'cap-2'], evidenceIds: [],
  }],
  projects: [
    { id: 'proj-1', name: 'Provena', role: 'Creator', description: 'Open-source framework for professional identity.', url: 'https://github.com/valenlb/provena', technologies: ['TypeScript', 'YAML'], capabilityIds: ['cap-2'], evidenceIds: [] },
    { id: 'proj-2', name: 'Observability Pipeline', role: 'Architect', description: 'Real-time monitoring for 200+ microservices.', technologies: ['Rust', 'Kafka'], capabilityIds: ['cap-1'], evidenceIds: [] },
  ],
  education: [],
  publications: [],
  certifications: [],
  recommendations: [],
  capabilities: [
    { id: 'cap-1', name: 'Distributed Systems', description: 'Event-driven architecture, consensus protocols.', evidenceIds: [] },
    { id: 'cap-2', name: 'Software Architecture', description: 'System design, domain-driven design.', evidenceIds: [] },
    { id: 'cap-3', name: 'Developer Tooling', description: 'CLI tools, CI/CD optimization.', evidenceIds: [] },
  ],
  evidence: [],
}

async function cmdDemo(format: string): Promise<void> {
  const entry = FORMAT_REGISTRY[format]
  if (!entry) err(`Unknown format "${format}". Use: ${formatsList()}`)
  const model = entry.project(DEMO_PROFILE)
  console.log(entry.render(model))
}

if (!command || command === '--help') {
  help()
  process.exit(0)
}

if (command === 'render') {
  const opts = parseArgs(args)
  if (opts.help) { renderHelp(); process.exit(0) }
  if (!opts.path) err('Missing workspace path.', 'Usage: provena render <workspace>')
  try {
    await cmdRender(opts.path, { format: opts.format, stdout: opts.stdout })
  } catch (e) {
    err(e instanceof Error ? e.message : String(e))
  }
} else if (command === 'validate') {
  const json = args.includes('--json')
  const path = args.find(a => !a.startsWith('--'))
  if (!path || args.includes('--help')) {
    console.error('Usage: provena validate <workspace> [--json]')
    process.exit(1)
  }
  try {
    await cmdValidate(path, { json })
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e)
    if (json) {
      console.log(JSON.stringify({ valid: false, workspace: path, errors: [message] }))
      process.exit(1)
    }
    err(message)
  }
} else if (command === 'evaluate') {
  const json = args.includes('--json')
  if (args.includes('--help')) {
    console.log('Usage: provena evaluate <workspace> (--jd <text> | --url <url>) [--json]')
    process.exit(0)
  }
  let path: string | undefined
  let jd: string | undefined
  let url: string | undefined
  for (let i = 0; i < args.length; i++) {
    const arg = args[i]!
    if (arg === '--jd') jd = args[++i]
    else if (arg === '--url') url = args[++i]
    else if (arg === '--json') continue
    else if (!arg.startsWith('--') && !path) path = arg
  }
  if (!path) {
    const message = 'Missing workspace path. Usage: provena evaluate <workspace> (--jd <text> | --url <url>) [--json]'
    if (json) {
      console.log(JSON.stringify({ error: message }))
      process.exit(1)
    }
    err(message)
  }
  try {
    await cmdEvaluate(path, { jd, url, json })
  } catch (e) {
    const message = e instanceof Error ? e.message : String(e)
    if (json) {
      console.log(JSON.stringify({ error: message }))
      process.exit(1)
    }
    err(message)
  }
} else if (command === 'init') {
  const path = args[0]
  if (!path || path === '--help') {
    console.error('Usage: provena init <workspace>')
    process.exit(1)
  }
  try {
    await cmdInit(path)
  } catch (e) {
    err(e instanceof Error ? e.message : String(e))
  }
} else if (command === 'demo') {
  const opts = parseArgs(args)
  try { await cmdDemo(opts.format) }
  catch (e) { err(e instanceof Error ? e.message : String(e)) }
} else if (command === 'add') {
  let workspacePath = '.'
  let text: string | undefined
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--workspace') workspacePath = args[++i] ?? '.'
    else if (!args[i]?.startsWith('--')) text = args[i]
  }
  try { await cmdAdd(workspacePath, text) }
  catch (e) { err(e instanceof Error ? e.message : String(e)) }
} else if (command === 'serve') {
  let workspacePath = '.'
  let port = 3000
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--workspace') workspacePath = args[++i] ?? '.'
    else if (args[i] === '--port') port = parseInt(args[++i] ?? '3000', 10)
  }
  try { await startServer(workspacePath, port) }
  catch (e) { err(e instanceof Error ? e.message : String(e)) }
} else if (command === 'mcp') {
  let baseUrl: string | undefined
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--url') baseUrl = args[++i]
  }
  try { await startMcpServer(baseUrl) }
  catch (e) { err(e instanceof Error ? e.message : String(e)) }
} else if (command === 'import') {
  const subcommand = args[0]
  if (subcommand === 'linkedin') {
    const zipPath = args[1]
    if (!zipPath || zipPath.startsWith('--')) {
      err('Usage: provena import linkedin <export.zip> [--workspace <path>] [--fresh]')
    }
    let workspacePath = '.'
    let fresh = false
    for (let i = 2; i < args.length; i++) {
      if (args[i] === '--workspace') workspacePath = args[++i] ?? '.'
      else if (args[i] === '--fresh') fresh = true
    }
    try { await cmdImportLinkedin(zipPath, workspacePath, { fresh }) }
    catch (e) { err(e instanceof Error ? e.message : String(e)) }
  } else {
    err(`Unknown import source: "${subcommand}". Available: linkedin`)
  }
} else if (command === 'landing') {
  const subcommand = args[0]
  if (subcommand === 'review') {
    try {
      const { hasDiff } = await runLandingReview(process.cwd())
      if (hasDiff) {
        console.log('Landing model has unaccepted changes compared to website/landing-snapshot.json')
        process.exit(1)
      } else {
        console.log('✓ Landing model matches website/landing-snapshot.json')
      }
    } catch (e) {
      err(e instanceof Error ? e.message : String(e))
    }
  } else if (subcommand === 'accept') {
    try {
      await runLandingAccept(process.cwd())
      console.log('✓ Updated website/landing-snapshot.json')
    } catch (e) {
      err(e instanceof Error ? e.message : String(e))
    }
  } else {
    err(`Unknown landing command: "${subcommand}". Available: review, accept`)
  }
} else {
  err(`Unknown command: "${command}"`, 'Available commands: render, validate, evaluate, init, landing, add, serve, mcp, demo, import')
}
