import { createStore, useStore } from '../store'
import { PROJECTS } from './projects'
import type { Route } from '../router'

/**
 * Reusable package registry (formerly the Capability Library).
 * SIMULATED: repositories, commits, qualification runs, usage, effort and spend avoided are demonstration data.
 */

export type Lifecycle = 'candidate' | 'under-qualification' | 'qualified' | 'deprecated'
export type PipelineStage = 'detected' | 'packaged' | 'under-qualification' | 'qualified'

export type Evidence = { run: string; suite: string; passed: number; total: number; date: string; version: string }

/** How the system found and packaged a capability after a project closed. */
export type Detection = {
  stage: PipelineStage
  detectedAt: string
  /** Why the detector proposed it. */
  signal: string
  /** Source and supporting artifacts it packaged. */
  artifacts: string[]
}

export type CapabilityStatus = 'approved' | 'candidate' | 'deprecated'
export type Qualification = 'qualified' | 'conditional' | 'pending' | 'failed'
export type Security = 'Public' | 'Internal' | 'Confidential' | 'Restricted'

export type CapabilityVersion = {
  version: string
  commit: string
  date: string
  note: string
  qualification: Qualification
}

export type ConfigOption = { key: string; type: string; required: boolean; default?: string; description: string }

export type AgentReference = { projectId: string; assignment: string; agent: string; version: string }

export type Capability = {
  id: string
  name: string
  category: string
  description: string
  version: string
  repo: string
  commit: string
  integrations: string[]
  /** Exported surface, one signature per line. */
  publicInterface: string[]
  /** Other capability ids this one requires. */
  requires: string[]
  /** Third-party packages or services. */
  packages: string[]
  config: ConfigOption[]
  security: Security
  qualification: Qualification
  status: CapabilityStatus
  projects: string[]
  limitations: string[]
  /** Estimated engineering hours a project avoids by reusing it. */
  effortAvoidedHours: number
  /** Architecture components, in order of the request path. */
  architecture: { name: string; role: string }[]
  usage: string
  versions: CapabilityVersion[]
  agentRefs: AgentReference[]
  owner: string
  successorId?: string
  // ── Package registry fields ──
  lifecycle: Lifecycle
  /** Project the package was extracted from. */
  origin: string
  useCases: string[]
  evidence: Evidence[]
  /** Estimated agent spend a consuming project avoids (USD). */
  spendAvoidedUsd: number
  detection?: Detection
}

type RawCapability = Omit<Capability, 'lifecycle' | 'origin' | 'useCases' | 'evidence' | 'spendAvoidedUsd' | 'detection'>

export const CATEGORIES = [
  'Specialized AI agents',
  'Agent networks',
  'Intelligence engines',
  'Predictive and optimization systems',
  'Recommendation systems',
  'Data ingestion and extraction',
  'Operational workflows',
  'Decision and evidence management',
  'Security and governance',
  'Evaluation and qualification frameworks',
  'Frontend and backend foundations',
] as const

export type Category = (typeof CATEGORIES)[number]

const BASE: RawCapability[] = [
  {
    id: 'auth-rbac',
    name: 'Supabase Auth + Role Policies',
    category: 'Authentication and authorization',
    description: 'Email, magic-link and Google sign-in with organisation-scoped roles enforced by generated row-level security policies.',
    version: '3.2.1',
    repo: 'buildsetgrow/cap-auth-rbac',
    commit: 'a41f9c2e7d',
    integrations: ['Supabase', 'Vercel', 'Google OAuth'],
    publicInterface: [
      'requireSession(req): Promise<Session>',
      'can(session, action: Action, resource: Resource): boolean',
      'withOrgScope<T>(query: Query<T>, orgId: string): Query<T>',
      'generatePolicies(roles: RoleMatrix): SqlMigration',
    ],
    requires: ['db-persistence', 'audit-log'],
    packages: ['@supabase/ssr ^0.4', 'zod ^3.23'],
    config: [
      { key: 'AUTH_PROVIDERS', type: 'string[]', required: true, default: "['email','google']", description: 'Enabled sign-in methods.' },
      { key: 'ROLE_MATRIX', type: 'path', required: true, description: 'YAML file mapping roles to actions and resources.' },
      { key: 'SESSION_TTL_HOURS', type: 'number', required: false, default: '12', description: 'Idle session lifetime.' },
      { key: 'ENFORCE_MFA_FOR', type: 'string[]', required: false, default: "['owner']", description: 'Roles required to enrol a second factor.' },
    ],
    security: 'Restricted',
    qualification: 'qualified',
    status: 'approved',
    projects: ['synq', 'thepmnow', 'adaptihire', 'barrelhopper'],
    limitations: ['No SAML/SSO; enterprise IdPs need the 4.x successor.', 'Role matrix changes require a migration and redeploy.'],
    effortAvoidedHours: 46,
    architecture: [
      { name: 'Edge middleware', role: 'Resolves session and org on every request' },
      { name: 'Policy engine', role: 'Pure function evaluating role matrix; no model calls' },
      { name: 'RLS generator', role: 'Emits Postgres policies from the same matrix' },
      { name: 'Audit hook', role: 'Writes sign-in and permission-denied events' },
    ],
    usage: `import { requireSession, can } from '@bsg/cap-auth-rbac@3.2.1'

const session = await requireSession(req)
if (!can(session, 'approve', { type: 'expense', orgId })) {
  return forbidden()
}`,
    versions: [
      { version: '3.2.1', commit: 'a41f9c2e7d', date: '2025-06-02', note: 'Fixes org scope leak on nested joins (SEC-118).', qualification: 'qualified' },
      { version: '3.2.0', commit: '7be20d19f4', date: '2025-05-14', note: 'Adds MFA enforcement by role.', qualification: 'qualified' },
      { version: '3.1.0', commit: 'c90a3e5b21', date: '2025-04-03', note: 'Generated RLS policies replace hand-written SQL.', qualification: 'qualified' },
      { version: '2.4.3', commit: '1f6d88a0ce', date: '2025-02-18', note: 'Last 2.x release. Deprecated.', qualification: 'qualified' },
    ],
    agentRefs: [
      { projectId: 'synq', assignment: 'BE-02 Session & org scoping', agent: 'Backend Engineer', version: '3.2.1' },
      { projectId: 'adaptihire', assignment: 'SEC-01 Role matrix', agent: 'Security Engineer', version: '3.2.1' },
      { projectId: 'barrelhopper', assignment: 'BE-01 Auth wiring', agent: 'Backend Engineer', version: '3.2.0' },
    ],
    owner: 'Security Engineer',
  },
  {
    id: 'email-ingest',
    name: 'Inbound Email Ingestion',
    category: 'Email ingestion',
    description: 'Receives forwarded mail through a signed webhook, normalises MIME, stores attachments and emits a typed message event.',
    version: '1.6.0',
    repo: 'buildsetgrow/cap-email-ingest',
    commit: '5d2c71ab09',
    integrations: ['Postmark', 'Supabase Storage'],
    publicInterface: ['handleInbound(req): Promise<InboundMessage>', 'onMessage(handler: (m: InboundMessage) => Promise<void>)', 'getAttachment(id): Promise<Blob>'],
    requires: ['db-persistence', 'audit-log'],
    packages: ['mailparser ^3.7'],
    config: [
      { key: 'INBOUND_DOMAIN', type: 'string', required: true, description: 'Domain that receives forwarded mail.' },
      { key: 'WEBHOOK_SECRET', type: 'secret', required: true, description: 'HMAC key for the provider webhook.' },
      { key: 'MAX_ATTACHMENT_MB', type: 'number', required: false, default: '20', description: 'Attachments above this are rejected.' },
    ],
    security: 'Confidential',
    qualification: 'qualified',
    status: 'approved',
    projects: ['synq', 'thepmnow'],
    limitations: ['Single inbound provider (Postmark).', 'No calendar invite parsing.'],
    effortAvoidedHours: 22,
    architecture: [
      { name: 'Webhook receiver', role: 'Verifies signature and deduplicates by Message-ID' },
      { name: 'MIME normaliser', role: 'Deterministic parsing to InboundMessage' },
      { name: 'Attachment store', role: 'Writes to a private bucket with signed URLs' },
    ],
    usage: `import { onMessage } from '@bsg/cap-email-ingest@1.6.0'

onMessage(async (m) => {
  await receipts.enqueue({ messageId: m.id, attachments: m.attachments })
})`,
    versions: [
      { version: '1.6.0', commit: '5d2c71ab09', date: '2025-05-28', note: 'Message-ID deduplication.', qualification: 'qualified' },
      { version: '1.5.2', commit: 'e03b6f7712', date: '2025-04-11', note: 'Signature verification hardening.', qualification: 'qualified' },
    ],
    agentRefs: [{ projectId: 'synq', assignment: 'INT-03 Receipt forwarding', agent: 'Integration Engineer', version: '1.6.0' }],
    owner: 'Integration Engineer',
  },
  {
    id: 'doc-ingest',
    name: 'Document Ingestion Pipeline',
    category: 'Document ingestion',
    description: 'Accepts PDF, DOCX and images, runs OCR when needed, chunks by layout and stores page-addressable text.',
    version: '2.1.4',
    repo: 'buildsetgrow/cap-doc-ingest',
    commit: '9ac4e12f30',
    integrations: ['Supabase Storage', 'OpenAI'],
    publicInterface: ['ingest(file: File, opts?: IngestOptions): Promise<DocumentRef>', 'getChunks(docId, range?): Promise<Chunk[]>', 'status(docId): IngestStatus'],
    requires: ['db-persistence'],
    packages: ['pdfjs-dist ^4.2', 'tesseract.js ^5'],
    config: [
      { key: 'OCR_MODE', type: "'auto' | 'always' | 'never'", required: false, default: "'auto'", description: 'When to run OCR.' },
      { key: 'CHUNK_TOKENS', type: 'number', required: false, default: '600', description: 'Target chunk size.' },
    ],
    security: 'Confidential',
    qualification: 'qualified',
    status: 'approved',
    projects: ['thepmnow', 'adaptihire'],
    limitations: ['Scanned tables lose column structure.', 'Files above 200 pages run as a background job (~4 min).'],
    effortAvoidedHours: 34,
    architecture: [
      { name: 'Upload intake', role: 'Type sniffing and virus scan' },
      { name: 'Layout parser', role: 'Deterministic text and block extraction' },
      { name: 'OCR fallback', role: 'Runs only on image-only pages' },
      { name: 'Chunk store', role: 'Page-addressable chunks with offsets' },
    ],
    usage: `import { ingest } from '@bsg/cap-doc-ingest@2.1.4'

const doc = await ingest(file, { ocr: 'auto' })`,
    versions: [
      { version: '2.1.4', commit: '9ac4e12f30', date: '2025-05-20', note: 'Faster OCR page detection.', qualification: 'qualified' },
      { version: '2.0.0', commit: '41ee2b7c08', date: '2025-03-02', note: 'Layout-aware chunking.', qualification: 'qualified' },
    ],
    agentRefs: [{ projectId: 'adaptihire', assignment: 'AI-02 Résumé parsing', agent: 'AI Intelligence Engineer', version: '2.1.4' }],
    owner: 'AI Intelligence Engineer',
  },
  {
    id: 'extract',
    name: 'Schema-Bound Extraction',
    category: 'Structured data extraction',
    description: 'Extracts fields into a Zod schema with per-field evidence spans, confidence and deterministic validation before any retry.',
    version: '1.9.2',
    repo: 'buildsetgrow/cap-extract',
    commit: 'b7f30e9d55',
    integrations: ['OpenAI'],
    publicInterface: ['extract<T>(schema: ZodSchema<T>, source: Chunk[]): Promise<Extraction<T>>', 'Extraction<T> { value: T; evidence: Span[]; confidence: number }'],
    requires: ['doc-ingest', 'ai-spend'],
    packages: ['zod ^3.23'],
    config: [
      { key: 'MODEL_TIER', type: "'economy' | 'standard'", required: false, default: "'economy'", description: 'Routing tier passed to the model router.' },
      { key: 'MAX_RETRIES', type: 'number', required: false, default: '1', description: 'Retries only after validation fails.' },
      { key: 'MIN_CONFIDENCE', type: 'number', required: false, default: '0.8', description: 'Below this, the field is flagged for review.' },
    ],
    security: 'Confidential',
    qualification: 'qualified',
    status: 'approved',
    projects: ['synq', 'thepmnow', 'adaptihire'],
    limitations: ['Nested arrays deeper than 3 levels are flattened.', 'Handwriting not supported.'],
    effortAvoidedHours: 28,
    architecture: [
      { name: 'Prompt compiler', role: 'Builds a compact prompt from the schema' },
      { name: 'Model call', role: 'Through the AI expenditure guard' },
      { name: 'Validator', role: 'Zod parse + evidence span check, no model' },
    ],
    usage: `import { extract } from '@bsg/cap-extract@1.9.2'

const { value, evidence } = await extract(ReceiptSchema, chunks)`,
    versions: [
      { version: '1.9.2', commit: 'b7f30e9d55', date: '2025-06-05', note: 'Evidence spans on every field.', qualification: 'qualified' },
      { version: '1.8.0', commit: '0c7a99e1b2', date: '2025-04-22', note: 'Economy tier default.', qualification: 'qualified' },
    ],
    agentRefs: [
      { projectId: 'synq', assignment: 'AI-01 Receipt extraction', agent: 'AI Intelligence Engineer', version: '1.9.2' },
      { projectId: 'thepmnow', assignment: 'AI-03 Status report parsing', agent: 'AI Intelligence Engineer', version: '1.8.0' },
    ],
    owner: 'AI Intelligence Engineer',
  },
  {
    id: 'entity-res',
    name: 'Entity Resolution',
    category: 'Entity resolution',
    description: 'Matches merchants, companies and people across sources using deterministic blocking, then a scored model pass for ambiguous pairs.',
    version: '0.9.0',
    repo: 'buildsetgrow/cap-entity-res',
    commit: '33d1a8c6fe',
    integrations: ['Supabase', 'OpenAI'],
    publicInterface: ['resolve(records: Record[], kind: EntityKind): Promise<Cluster[]>', 'merge(clusterId, decision): Promise<void>'],
    requires: ['db-persistence', 'semantic-search'],
    packages: ['fastest-levenshtein ^1.0'],
    config: [
      { key: 'AUTO_MERGE_THRESHOLD', type: 'number', required: false, default: '0.93', description: 'Above this, pairs merge without review.' },
      { key: 'REVIEW_QUEUE', type: 'boolean', required: false, default: 'true', description: 'Send borderline pairs to a human queue.' },
    ],
    security: 'Confidential',
    qualification: 'conditional',
    status: 'candidate',
    projects: ['synq'],
    limitations: ['Person matching not qualified for hiring use (bias review pending).', 'Batch size capped at 5,000 records.'],
    effortAvoidedHours: 30,
    architecture: [
      { name: 'Blocking', role: 'Deterministic candidate pair generation' },
      { name: 'Scorer', role: 'Model scoring only for pairs between 0.6–0.93' },
      { name: 'Cluster store', role: 'Versioned merges with undo' },
    ],
    usage: `import { resolve } from '@bsg/cap-entity-res@0.9.0'

const clusters = await resolve(merchants, 'merchant')`,
    versions: [
      { version: '0.9.0', commit: '33d1a8c6fe', date: '2025-06-08', note: 'Release candidate. Conditional qualification.', qualification: 'conditional' },
      { version: '0.8.1', commit: 'aa09c4d3e1', date: '2025-05-10', note: 'Blocking rules for merchants.', qualification: 'pending' },
    ],
    agentRefs: [{ projectId: 'synq', assignment: 'AI-04 Merchant matching', agent: 'AI Intelligence Engineer', version: '0.9.0' }],
    owner: 'AI Intelligence Engineer',
  },
  {
    id: 'semantic-search',
    name: 'pgvector Semantic Search',
    category: 'Semantic search',
    description: 'Hybrid keyword and embedding search over Postgres with tenant filters applied before ranking.',
    version: '2.3.0',
    repo: 'buildsetgrow/cap-semantic-search',
    commit: 'f12e6a4b90',
    integrations: ['Supabase', 'OpenAI'],
    publicInterface: ['index(docs: Indexable[]): Promise<void>', 'search(q: string, filter: Filter, k?: number): Promise<Hit[]>'],
    requires: ['db-persistence', 'auth-rbac'],
    packages: ['pgvector 0.7'],
    config: [
      { key: 'EMBEDDING_MODEL', type: 'string', required: false, default: "'text-embedding-3-small'", description: 'Embedding model.' },
      { key: 'HYBRID_WEIGHT', type: 'number', required: false, default: '0.35', description: 'Keyword share of the final score.' },
    ],
    security: 'Internal',
    qualification: 'qualified',
    status: 'approved',
    projects: ['thepmnow', 'adaptihire', 'barrelhopper'],
    limitations: ['Re-embedding required when the model changes.', 'No cross-tenant search by design.'],
    effortAvoidedHours: 24,
    architecture: [
      { name: 'Indexer', role: 'Batches embeddings, skips unchanged content by hash' },
      { name: 'Query planner', role: 'Applies tenant filter before ranking' },
      { name: 'Ranker', role: 'Reciprocal rank fusion' },
    ],
    usage: `import { search } from '@bsg/cap-semantic-search@2.3.0'

const hits = await search('late supplier deliveries', { orgId }, 10)`,
    versions: [
      { version: '2.3.0', commit: 'f12e6a4b90', date: '2025-05-30', note: 'Hash-based re-index skipping.', qualification: 'qualified' },
      { version: '2.2.0', commit: '6b8d0c2a17', date: '2025-04-01', note: 'Hybrid ranking.', qualification: 'qualified' },
    ],
    agentRefs: [{ projectId: 'barrelhopper', assignment: 'AI-02 Menu search', agent: 'AI Intelligence Engineer', version: '2.3.0' }],
    owner: 'Backend Engineer',
  },
  {
    id: 'recs',
    name: 'Recommendation Engine',
    category: 'Recommendation intelligence',
    description: 'Candidate retrieval plus rules-and-model reranking with explanations a user can read.',
    version: '1.2.0',
    repo: 'buildsetgrow/cap-recs',
    commit: '2e7b54c1a8',
    integrations: ['Supabase', 'OpenAI'],
    publicInterface: ['recommend(userId, context, n?): Promise<Recommendation[]>', 'feedback(recId, signal): Promise<void>'],
    requires: ['semantic-search', 'ai-spend'],
    packages: [],
    config: [
      { key: 'EXPLAIN', type: 'boolean', required: false, default: 'true', description: 'Return a one-line reason per item.' },
      { key: 'DIVERSITY', type: 'number', required: false, default: '0.3', description: 'MMR diversity factor.' },
    ],
    security: 'Internal',
    qualification: 'qualified',
    status: 'approved',
    projects: ['barrelhopper'],
    limitations: ['Cold start relies on rules only for the first 5 interactions.'],
    effortAvoidedHours: 36,
    architecture: [
      { name: 'Retriever', role: 'Semantic + popularity candidates' },
      { name: 'Rules filter', role: 'Hard constraints (age, availability)' },
      { name: 'Reranker', role: 'Economy model, cached per context' },
    ],
    usage: `import { recommend } from '@bsg/cap-recs@1.2.0'

const items = await recommend(user.id, { occasion: 'dinner' }, 6)`,
    versions: [{ version: '1.2.0', commit: '2e7b54c1a8', date: '2025-05-19', note: 'Readable explanations.', qualification: 'qualified' }],
    agentRefs: [{ projectId: 'barrelhopper', assignment: 'AI-01 Pairing recommendations', agent: 'AI Intelligence Engineer', version: '1.2.0' }],
    owner: 'AI Intelligence Engineer',
  },
  {
    id: 'optimizer',
    name: 'Constrained Cost Optimizer',
    category: 'Predictive optimization',
    description: 'Solves for the lowest-cost option under user constraints with a forecast of price movement.',
    version: '0.6.2',
    repo: 'buildsetgrow/cap-optimizer',
    commit: 'c6a0f9e321',
    integrations: ['Supabase'],
    publicInterface: ['optimize(options: Option[], constraints: Constraint[]): Plan', 'forecast(series: Point[], horizonDays): Forecast'],
    requires: ['db-persistence'],
    packages: ['javascript-lp-solver ^0.4'],
    config: [{ key: 'HORIZON_DAYS', type: 'number', required: false, default: '30', description: 'Forecast window.' }],
    security: 'Internal',
    qualification: 'pending',
    status: 'candidate',
    projects: ['synq'],
    limitations: ['Forecast unqualified beyond 30 days.', 'No multi-currency support.'],
    effortAvoidedHours: 40,
    architecture: [
      { name: 'Solver', role: 'Deterministic LP; no model calls' },
      { name: 'Forecaster', role: 'Seasonal baseline with error bands' },
    ],
    usage: `import { optimize } from '@bsg/cap-optimizer@0.6.2'

const plan = optimize(fares, [{ maxStops: 1 }, { arriveBy }])`,
    versions: [{ version: '0.6.2', commit: 'c6a0f9e321', date: '2025-06-09', note: 'Awaiting qualification run Q-221.', qualification: 'pending' }],
    agentRefs: [{ projectId: 'synq', assignment: 'BE-05 Fare optimisation', agent: 'Backend Engineer', version: '0.6.2' }],
    owner: 'Backend Engineer',
  },
  {
    id: 'workflow',
    name: 'Durable Workflow Runner',
    category: 'Workflow orchestration',
    description: 'Step functions on Postgres with retries, timeouts and idempotency keys. No external queue required.',
    version: '2.0.3',
    repo: 'buildsetgrow/cap-workflow',
    commit: '8d4e1b7f62',
    integrations: ['Supabase', 'Vercel Cron'],
    publicInterface: ['defineWorkflow(name, steps: Step[]): Workflow', 'start(workflow, input, key?): RunId', 'signal(runId, event)'],
    requires: ['db-persistence', 'audit-log'],
    packages: [],
    config: [
      { key: 'MAX_ATTEMPTS', type: 'number', required: false, default: '3', description: 'Per-step attempt ceiling.' },
      { key: 'STEP_TIMEOUT_S', type: 'number', required: false, default: '120', description: 'Hard timeout per step.' },
    ],
    security: 'Internal',
    qualification: 'qualified',
    status: 'approved',
    projects: ['synq', 'thepmnow', 'adaptihire', 'barrelhopper'],
    limitations: ['Steps longer than 5 minutes must be split.'],
    effortAvoidedHours: 52,
    architecture: [
      { name: 'Run table', role: 'Append-only step log' },
      { name: 'Scheduler', role: 'Cron-driven poller with row locks' },
      { name: 'Signal bus', role: 'Resumes runs waiting on approvals' },
    ],
    usage: `import { defineWorkflow, start } from '@bsg/cap-workflow@2.0.3'

const onboard = defineWorkflow('onboard', [verify, provision, notify])
await start(onboard, { orgId }, \`onboard:\${orgId}\`)`,
    versions: [
      { version: '2.0.3', commit: '8d4e1b7f62', date: '2025-05-26', note: 'Idempotency key collisions fixed.', qualification: 'qualified' },
      { version: '2.0.0', commit: 'd2c9a0e114', date: '2025-03-20', note: 'Postgres-native runner replaces Inngest.', qualification: 'qualified' },
    ],
    agentRefs: [
      { projectId: 'thepmnow', assignment: 'BE-03 Weekly digest job', agent: 'Backend Engineer', version: '2.0.3' },
      { projectId: 'adaptihire', assignment: 'BE-01 Pipeline stages', agent: 'Backend Engineer', version: '2.0.3' },
    ],
    owner: 'Backend Engineer',
  },
  {
    id: 'approvals',
    name: 'Human Approval Gate',
    category: 'Human approval mechanisms',
    description: 'Pauses a workflow for a named approver, with evidence, a deadline and an escalation path.',
    version: '1.4.0',
    repo: 'buildsetgrow/cap-approvals',
    commit: '4fa8c2d0b3',
    integrations: ['Supabase', 'Postmark', 'Slack'],
    publicInterface: ['requestApproval(req: ApprovalRequest): Promise<ApprovalId>', 'decide(id, decision, note?)', 'onDecided(id, handler)'],
    requires: ['workflow', 'notify', 'audit-log'],
    packages: [],
    config: [
      { key: 'DEFAULT_SLA_HOURS', type: 'number', required: false, default: '24', description: 'Escalates after this.' },
      { key: 'ESCALATE_TO', type: 'role', required: true, description: 'Role notified when SLA lapses.' },
    ],
    security: 'Confidential',
    qualification: 'qualified',
    status: 'approved',
    projects: ['thepmnow', 'adaptihire'],
    limitations: ['Single approver per request; quorum in roadmap.'],
    effortAvoidedHours: 18,
    architecture: [
      { name: 'Request store', role: 'Evidence links and deadline' },
      { name: 'Notifier', role: 'Email and Slack' },
      { name: 'Signal', role: 'Resumes the waiting workflow' },
    ],
    usage: `import { requestApproval } from '@bsg/cap-approvals@1.4.0'

await requestApproval({ subject: 'Offer above band', approver: 'hiring-lead', evidence })`,
    versions: [{ version: '1.4.0', commit: '4fa8c2d0b3', date: '2025-05-12', note: 'Escalation path.', qualification: 'qualified' }],
    agentRefs: [{ projectId: 'adaptihire', assignment: 'BE-04 Offer approvals', agent: 'Backend Engineer', version: '1.4.0' }],
    owner: 'Backend Engineer',
  },
  {
    id: 'decisions',
    name: 'Decision & Evidence Register',
    category: 'Decision and evidence management',
    description: 'Stores decisions with rationale, linked evidence and supersession, searchable by project and topic.',
    version: '1.1.2',
    repo: 'buildsetgrow/cap-decisions',
    commit: '7c3e9a1d48',
    integrations: ['Supabase'],
    publicInterface: ['record(decision: Decision): Promise<DecisionId>', 'supersede(id, next: Decision)', 'query(filter): Promise<Decision[]>'],
    requires: ['db-persistence', 'semantic-search'],
    packages: [],
    config: [{ key: 'RETENTION_DAYS', type: 'number', required: false, default: '730', description: 'How long evidence is kept.' }],
    security: 'Confidential',
    qualification: 'qualified',
    status: 'approved',
    projects: ['thepmnow'],
    limitations: ['Evidence files over 50 MB stored by reference only.'],
    effortAvoidedHours: 16,
    architecture: [
      { name: 'Register', role: 'Append-only decisions with supersession links' },
      { name: 'Evidence links', role: 'Commit, file and URL references' },
    ],
    usage: `import { record } from '@bsg/cap-decisions@1.1.2'

await record({ topic: 'pricing', decision, rationale, evidence: [commitSha] })`,
    versions: [{ version: '1.1.2', commit: '7c3e9a1d48', date: '2025-04-28', note: 'Topic search.', qualification: 'qualified' }],
    agentRefs: [{ projectId: 'thepmnow', assignment: 'BE-06 Decision log', agent: 'Backend Engineer', version: '1.1.2' }],
    owner: 'Solution Architect',
  },
  {
    id: 'ai-spend',
    name: 'AI Expenditure Guard',
    category: 'AI expenditure controls',
    description: 'Wraps every model call with per-tenant budgets, caching, and a hard stop that fails closed.',
    version: '2.2.0',
    repo: 'buildsetgrow/cap-ai-spend',
    commit: 'e9b1c47a20',
    integrations: ['OpenAI', 'Supabase'],
    publicInterface: ['guarded(call: ModelCall, scope: BudgetScope): Promise<Result>', 'usage(scope, period): Usage', 'setLimit(scope, { warnUsd, stopUsd })'],
    requires: ['db-persistence'],
    packages: ['openai ^4.52'],
    config: [
      { key: 'CACHE_TTL_S', type: 'number', required: false, default: '86400', description: 'Response cache lifetime for identical prompts.' },
      { key: 'FAIL_MODE', type: "'closed' | 'degrade'", required: false, default: "'closed'", description: 'What happens past the hard stop.' },
    ],
    security: 'Internal',
    qualification: 'qualified',
    status: 'approved',
    projects: ['synq', 'thepmnow', 'adaptihire', 'barrelhopper'],
    limitations: ['Streaming responses are metered at completion.'],
    effortAvoidedHours: 20,
    architecture: [
      { name: 'Meter', role: 'Counts input, cached and output tokens' },
      { name: 'Cache', role: 'Prompt-hash response cache' },
      { name: 'Limiter', role: 'Warn and stop thresholds per scope' },
    ],
    usage: `import { guarded } from '@bsg/cap-ai-spend@2.2.0'

const res = await guarded(() => openai.responses.create(req), { orgId, feature: 'extract' })`,
    versions: [{ version: '2.2.0', commit: 'e9b1c47a20', date: '2025-06-01', note: 'Cached-input metering.', qualification: 'qualified' }],
    agentRefs: [{ projectId: 'synq', assignment: 'AI-01 Receipt extraction', agent: 'AI Intelligence Engineer', version: '2.2.0' }],
    owner: 'AI Intelligence Engineer',
  },
  {
    id: 'evals',
    name: 'Eval & Regression Harness',
    category: 'Evaluation and regression frameworks',
    description: 'Golden-set evaluations for AI features and snapshot regressions for deterministic code, run per commit.',
    version: '1.7.1',
    repo: 'buildsetgrow/cap-evals',
    commit: '0b5d8e3c91',
    integrations: ['GitHub Actions', 'OpenAI'],
    publicInterface: ['defineSuite(name, cases: Case[], graders: Grader[])', 'run(suite, commit): Promise<SuiteResult>', 'compare(a: SuiteResult, b: SuiteResult): Diff'],
    requires: ['ai-spend'],
    packages: ['vitest ^1.6'],
    config: [
      { key: 'PASS_THRESHOLD', type: 'number', required: false, default: '0.95', description: 'Minimum suite pass rate.' },
      { key: 'ARTIFACT_STORE', type: 'string', required: true, description: 'Where results are archived (outside agent context).' },
    ],
    security: 'Internal',
    qualification: 'qualified',
    status: 'approved',
    projects: ['synq', 'thepmnow', 'adaptihire', 'barrelhopper'],
    limitations: ['Model-graded cases cost ~$0.004 each.'],
    effortAvoidedHours: 26,
    architecture: [
      { name: 'Runner', role: 'Deterministic cases first, model graders second' },
      { name: 'Archive', role: 'Historical results kept out of agent context' },
    ],
    usage: `import { run } from '@bsg/cap-evals@1.7.1'

const result = await run(extractionSuite, process.env.GIT_SHA)`,
    versions: [{ version: '1.7.1', commit: '0b5d8e3c91', date: '2025-05-22', note: 'Archive outside agent context.', qualification: 'qualified' }],
    agentRefs: [{ projectId: 'thepmnow', assignment: 'QA-02 Regression suite', agent: 'Independent Qualification Engineer', version: '1.7.1' }],
    owner: 'Independent Qualification Engineer',
  },
  {
    id: 'notify',
    name: 'Notification Service',
    category: 'Notifications',
    description: 'Email, in-app and Slack notifications from one template set with user preferences and digests.',
    version: '1.3.0',
    repo: 'buildsetgrow/cap-notify',
    commit: 'a8e2f60d17',
    integrations: ['Postmark', 'Slack', 'Supabase Realtime'],
    publicInterface: ['notify(userId, template, data, channels?)', 'digest(userId, period)'],
    requires: ['db-persistence'],
    packages: ['react-email ^2'],
    config: [{ key: 'FROM_ADDRESS', type: 'string', required: true, description: 'Sender address.' }],
    security: 'Internal',
    qualification: 'qualified',
    status: 'approved',
    projects: ['synq', 'thepmnow', 'barrelhopper'],
    limitations: ['No SMS channel.'],
    effortAvoidedHours: 14,
    architecture: [
      { name: 'Router', role: 'Applies preferences and quiet hours' },
      { name: 'Templates', role: 'Shared React Email templates' },
    ],
    usage: `import { notify } from '@bsg/cap-notify@1.3.0'

await notify(user.id, 'trip-saved', { amount })`,
    versions: [{ version: '1.3.0', commit: 'a8e2f60d17', date: '2025-04-30', note: 'Digests.', qualification: 'qualified' }],
    agentRefs: [{ projectId: 'synq', assignment: 'FE-06 Savings alerts', agent: 'Frontend Engineer', version: '1.3.0' }],
    owner: 'Backend Engineer',
  },
  {
    id: 'reporting',
    name: 'Report Builder',
    category: 'Reporting',
    description: 'Parameterised SQL reports rendered to table, chart and PDF, cached by parameters.',
    version: '0.8.4',
    repo: 'buildsetgrow/cap-reporting',
    commit: '5f9c3b2e06',
    integrations: ['Supabase'],
    publicInterface: ['defineReport(sql, params: ParamSchema)', 'render(report, params, format)'],
    requires: ['db-persistence', 'auth-rbac'],
    packages: ['@react-pdf/renderer ^3'],
    config: [{ key: 'CACHE_MINUTES', type: 'number', required: false, default: '15', description: 'Result cache.' }],
    security: 'Internal',
    qualification: 'failed',
    status: 'candidate',
    projects: [],
    limitations: ['Qualification Q-209 failed: PDF export ignores org scope on joined tables.'],
    effortAvoidedHours: 18,
    architecture: [
      { name: 'Query layer', role: 'Parameter-bound SQL' },
      { name: 'Renderers', role: 'Table, chart, PDF' },
    ],
    usage: `import { render } from '@bsg/cap-reporting@0.8.4'

await render(weeklyOps, { orgId }, 'pdf')`,
    versions: [{ version: '0.8.4', commit: '5f9c3b2e06', date: '2025-06-06', note: 'Failed authorization boundary suite.', qualification: 'failed' }],
    agentRefs: [],
    owner: 'Backend Engineer',
  },
  {
    id: 'db-persistence',
    name: 'Supabase Persistence Kit',
    category: 'Database persistence',
    description: 'Typed repository layer, migration conventions and a generated schema reference for Supabase Postgres.',
    version: '4.0.2',
    repo: 'buildsetgrow/cap-db-kit',
    commit: 'd7a1e5c983',
    integrations: ['Supabase'],
    publicInterface: ['repo<T>(table): Repository<T>', 'migrate(dir): Promise<MigrationResult>', 'schemaReference(): SchemaDoc'],
    requires: [],
    packages: ['@supabase/supabase-js ^2.43', 'kysely ^0.27'],
    config: [
      { key: 'SUPABASE_URL', type: 'string', required: true, description: 'Project URL.' },
      { key: 'SERVICE_ROLE_KEY', type: 'secret', required: true, description: 'Server-only key.' },
      { key: 'MIGRATIONS_DIR', type: 'path', required: false, default: "'supabase/migrations'", description: 'Ordered SQL migrations.' },
    ],
    security: 'Restricted',
    qualification: 'qualified',
    status: 'approved',
    projects: ['synq', 'thepmnow', 'adaptihire', 'barrelhopper'],
    limitations: ['Down-migrations not generated; rollback uses forward fixes.'],
    effortAvoidedHours: 38,
    architecture: [
      { name: 'Repositories', role: 'Typed CRUD with org scoping' },
      { name: 'Migrator', role: 'Preserves deployed history' },
      { name: 'Schema reference', role: 'Regenerated on every migration' },
    ],
    usage: `import { repo } from '@bsg/cap-db-kit@4.0.2'

const trips = repo<Trip>('trips')
await trips.insert({ orgId, destination })`,
    versions: [
      { version: '4.0.2', commit: 'd7a1e5c983', date: '2025-05-29', note: 'Schema reference generation.', qualification: 'qualified' },
      { version: '4.0.0', commit: '19b6f2a7c4', date: '2025-04-15', note: 'Kysely repositories.', qualification: 'qualified' },
    ],
    agentRefs: [
      { projectId: 'synq', assignment: 'DB-01 Core schema', agent: 'Database Engineer', version: '4.0.2' },
      { projectId: 'barrelhopper', assignment: 'DB-01 Catalogue schema', agent: 'Database Engineer', version: '4.0.2' },
    ],
    owner: 'Database Engineer',
  },
  {
    id: 'audit-log',
    name: 'Audit Log',
    category: 'Audit logging',
    description: 'Append-only, tamper-evident event log with actor, action, resource and before/after diff.',
    version: '1.5.1',
    repo: 'buildsetgrow/cap-audit-log',
    commit: '6e0d9b4a2f',
    integrations: ['Supabase'],
    publicInterface: ['audit(event: AuditEvent): Promise<void>', 'trail(resource, range?): Promise<AuditEvent[]>'],
    requires: ['db-persistence'],
    packages: [],
    config: [{ key: 'HASH_CHAIN', type: 'boolean', required: false, default: 'true', description: 'Chain event hashes for tamper evidence.' }],
    security: 'Restricted',
    qualification: 'qualified',
    status: 'approved',
    projects: ['synq', 'thepmnow', 'adaptihire', 'barrelhopper'],
    limitations: ['Export limited to 100k events per request.'],
    effortAvoidedHours: 12,
    architecture: [
      { name: 'Writer', role: 'Insert-only table, no update grant' },
      { name: 'Hash chain', role: 'Detects deletion or edits' },
    ],
    usage: `import { audit } from '@bsg/cap-audit-log@1.5.1'

await audit({ actor, action: 'role.change', resource, diff })`,
    versions: [{ version: '1.5.1', commit: '6e0d9b4a2f', date: '2025-05-07', note: 'Hash chain verification job.', qualification: 'qualified' }],
    agentRefs: [{ projectId: 'adaptihire', assignment: 'SEC-02 Audit coverage', agent: 'Security Engineer', version: '1.5.1' }],
    owner: 'Security Engineer',
  },
  {
    id: 'auth-legacy',
    name: 'Clerk Auth Adapter',
    category: 'Authentication and authorization',
    description: 'Earlier authentication adapter on Clerk. Superseded by Supabase Auth + Role Policies.',
    version: '1.8.0',
    repo: 'buildsetgrow/cap-auth-clerk',
    commit: '2b4e7f9a10',
    integrations: ['Clerk', 'Vercel'],
    publicInterface: ['requireUser(req): Promise<User>'],
    requires: [],
    packages: ['@clerk/nextjs ^4'],
    config: [{ key: 'CLERK_SECRET_KEY', type: 'secret', required: true, description: 'Clerk API key.' }],
    security: 'Restricted',
    qualification: 'qualified',
    status: 'deprecated',
    projects: [],
    limitations: ['No row-level security integration.', 'Second identity store outside Supabase.'],
    effortAvoidedHours: 0,
    architecture: [{ name: 'Middleware', role: 'Clerk session check' }],
    usage: `// Deprecated — use @bsg/cap-auth-rbac@3.2.1`,
    versions: [{ version: '1.8.0', commit: '2b4e7f9a10', date: '2024-12-10', note: 'Final release.', qualification: 'qualified' }],
    agentRefs: [],
    owner: 'Security Engineer',
    successorId: 'auth-rbac',
  },
]

// ── Packages added since the registry replaced the library ──────────────────

const ADDED: RawCapability[] = [
  pkg({
    id: 'agent-support',
    name: 'Support Triage Agent',
    description: 'Reads inbound support requests, classifies urgency and intent, drafts a reply with cited sources and routes anything uncertain to a person.',
    version: '1.3.0',
    commit: '8a1c4e0b72',
    publicInterface: ['triage(ticket: Ticket): Promise<Triage>', 'draftReply(ticket, sources: Chunk[]): Promise<Draft>', 'Triage { intent; urgency; confidence; route: "auto" | "human" }'],
    requires: ['semantic-search', 'ai-spend', 'approvals'],
    integrations: ['OpenAI', 'Postmark'],
    owner: 'AI Intelligence Engineer',
    effortAvoidedHours: 44,
    projects: ['thepmnow'],
    status: 'approved',
    qualification: 'qualified',
    security: 'Confidential',
    limitations: ['English only.', 'Drafts are never sent without human approval in regulated domains.'],
  }),
  pkg({
    id: 'agent-net-research',
    name: 'Research & Critique Network',
    description: 'Planner, researcher and critic agents that produce a sourced brief, with the critic blocking claims that lack evidence.',
    version: '0.9.4',
    commit: 'c3f7a92e15',
    publicInterface: ['brief(question: string, scope: Scope): Promise<Brief>', 'Brief { claims: Claim[]; sources: Source[]; rejected: Claim[] }'],
    requires: ['semantic-search', 'decisions', 'ai-spend'],
    integrations: ['OpenAI'],
    owner: 'Solution Architect',
    effortAvoidedHours: 58,
    projects: ['adaptihire'],
    status: 'candidate',
    qualification: 'pending',
    limitations: ['Runs cost ~$0.40 each at standard tier.', 'Critic calibration only qualified on business topics.'],
  }),
  pkg({
    id: 'ui-console',
    name: 'Operator Console Kit',
    description: 'App shell, dense tables, drawers, status language and empty states for internal operator tools, on the BuildSetGrow tokens.',
    version: '2.4.0',
    commit: '1e9b5d3c48',
    publicInterface: ['<AppShell nav={…} />', '<Table columns rows renderExpanded />', '<Drawer open title footer />', '<StatusBadge tone label />'],
    requires: ['auth-rbac'],
    integrations: ['Vercel'],
    owner: 'Frontend Engineer',
    effortAvoidedHours: 32,
    projects: ['synq', 'thepmnow', 'adaptihire', 'barrelhopper'],
    status: 'approved',
    qualification: 'qualified',
    packages: ['react ^18', 'tailwindcss ^4'],
    limitations: ['Desktop-first; consumer mobile apps need their own shell.'],
  }),
  pkg({
    id: 'age-gate',
    name: 'Age Verification Gate',
    description: 'Date-of-birth and jurisdiction check before age-restricted content, with an auditable consent record.',
    version: '1.0.0',
    commit: '5b2e8d1f90',
    publicInterface: ['verifyAge(dob: string, region: Region): AgeResult', '<AgeGate region onPass />'],
    requires: ['audit-log'],
    integrations: ['Supabase'],
    owner: 'Security Engineer',
    effortAvoidedHours: 12,
    projects: [],
    status: 'approved',
    qualification: 'qualified',
    security: 'Confidential',
    limitations: ['Self-declared age only; no document verification.'],
  }),
  pkg({
    id: 'taste-profile',
    name: 'Taste Profile Engine',
    description: 'Builds a preference vector from ratings and free-text notes, and explains which traits drive each match.',
    version: '0.5.0',
    commit: 'e47c0a9b31',
    publicInterface: ['profile(userId): Promise<TasteProfile>', 'learn(userId, signal: Rating | Note): Promise<void>', 'explain(profile, item): Trait[]'],
    requires: ['semantic-search', 'db-persistence'],
    integrations: ['Supabase', 'OpenAI'],
    owner: 'AI Intelligence Engineer',
    effortAvoidedHours: 30,
    projects: [],
    status: 'candidate',
    qualification: 'pending',
    limitations: ['Needs ~10 ratings before profiles stabilise.'],
  }),
  pkg({
    id: 'menu-ingest',
    name: 'Menu & Catalogue Importer',
    description: 'Imports product catalogues from CSV, PDF menus and supplier feeds into a normalised item schema with variant handling.',
    version: '0.2.0',
    commit: '9d0f6b2a84',
    publicInterface: ['importCatalogue(source: Source): Promise<ImportResult>', 'ImportResult { items: Item[]; rejected: Row[] }'],
    requires: ['doc-ingest', 'extract'],
    integrations: ['Supabase Storage'],
    owner: 'Integration Engineer',
    effortAvoidedHours: 20,
    projects: [],
    status: 'candidate',
    qualification: 'pending',
    limitations: ['Supplier feed mapping is per-supplier config.'],
  }),
  pkg({
    id: 'agent-pairing',
    name: 'Pairing Advisor Agent',
    description: 'Conversational agent that recommends pairings from a catalogue, grounded in the taste profile and stock levels.',
    version: '0.1.0',
    commit: '2a6c9e1d07',
    publicInterface: ['advise(userId, prompt: string): Promise<Advice>'],
    requires: ['recs', 'taste-profile', 'ai-spend'],
    integrations: ['OpenAI'],
    owner: 'AI Intelligence Engineer',
    effortAvoidedHours: 26,
    projects: [],
    status: 'candidate',
    qualification: 'pending',
    limitations: ['Domain prompts are food-and-beverage specific; generalising needs a config layer.'],
  }),
]

const META: Record<string, { category: Category; origin: string; useCases: string[]; detection?: Detection }> = {
  'auth-rbac': { category: 'Security and governance', origin: 'tallyroom', useCases: ['Multi-tenant SaaS sign-in', 'Role-gated approvals', 'Row-level data isolation'] },
  'email-ingest': { category: 'Data ingestion and extraction', origin: 'harborline', useCases: ['Receipt and invoice forwarding', 'Shared inbox automation'] },
  'doc-ingest': { category: 'Data ingestion and extraction', origin: 'harborline', useCases: ['Contract and résumé intake', 'Knowledge-base indexing'] },
  extract: { category: 'Data ingestion and extraction', origin: 'harborline', useCases: ['Receipt fields', 'Status report parsing', 'Form digitisation'] },
  'entity-res': { category: 'Intelligence engines', origin: 'synq', useCases: ['Merchant deduplication', 'Supplier master data'] },
  'semantic-search': { category: 'Intelligence engines', origin: 'harborline', useCases: ['In-app search', 'Retrieval for agents', 'Similar-item lookup'] },
  recs: { category: 'Recommendation systems', origin: 'harborline', useCases: ['Product recommendations', 'Next-best action', 'Content discovery'] },
  optimizer: { category: 'Predictive and optimization systems', origin: 'synq', useCases: ['Fare and price optimisation', 'Budget allocation'] },
  workflow: { category: 'Operational workflows', origin: 'harborline', useCases: ['Onboarding pipelines', 'Scheduled digests', 'Approval-paused jobs'] },
  approvals: { category: 'Decision and evidence management', origin: 'harborline', useCases: ['Spend approvals', 'Offer approvals', 'Release sign-off'] },
  decisions: { category: 'Decision and evidence management', origin: 'tallyroom', useCases: ['Architecture decision log', 'Audit-ready rationale'] },
  'ai-spend': { category: 'Security and governance', origin: 'tallyroom', useCases: ['Per-tenant AI budgets', 'Model call caching'] },
  evals: { category: 'Evaluation and qualification frameworks', origin: 'harborline', useCases: ['AI feature golden sets', 'Per-commit regression gates'] },
  notify: { category: 'Frontend and backend foundations', origin: 'tallyroom', useCases: ['Transactional email', 'In-app alerts', 'Slack digests'] },
  reporting: { category: 'Frontend and backend foundations', origin: 'thepmnow', useCases: ['Weekly operations reports', 'PDF exports'] },
  'db-persistence': { category: 'Frontend and backend foundations', origin: 'tallyroom', useCases: ['Any Supabase-backed product'] },
  'audit-log': { category: 'Security and governance', origin: 'tallyroom', useCases: ['Compliance trails', 'Permission change history'] },
  'auth-legacy': { category: 'Security and governance', origin: 'tallyroom', useCases: ['None — use Supabase Auth + Role Policies'] },
  'agent-support': { category: 'Specialized AI agents', origin: 'harborline', useCases: ['Customer support triage', 'Internal helpdesk'] },
  'agent-net-research': { category: 'Agent networks', origin: 'harborline', useCases: ['Market and candidate research', 'Due-diligence briefs'] },
  'ui-console': { category: 'Frontend and backend foundations', origin: 'tallyroom', useCases: ['Internal operator tools', 'Admin consoles'] },
  'age-gate': {
    category: 'Security and governance',
    origin: 'barrelhopper',
    useCases: ['Alcohol, gaming and age-restricted retail'],
    detection: { stage: 'qualified', detectedAt: 'Jun 09', signal: 'Self-contained module with no BarrelHopper-specific imports; clean public interface.', artifacts: ['src/compliance/age-gate/**', 'tests/age-gate.spec.ts', 'docs/age-gate.md'] },
  },
  'taste-profile': {
    category: 'Recommendation systems',
    origin: 'barrelhopper',
    useCases: ['Food and drink', 'Fragrance and fashion', 'Media preferences'],
    detection: { stage: 'under-qualification', detectedAt: 'Jun 09', signal: 'Preference model reused by 3 workstreams inside BarrelHopper; no overlap with Recommendation Engine.', artifacts: ['src/intelligence/taste/**', 'evals/taste-golden.jsonl', 'contracts/taste-profile.ts'] },
  },
  'menu-ingest': {
    category: 'Data ingestion and extraction',
    origin: 'barrelhopper',
    useCases: ['Restaurant menus', 'Retail catalogues', 'Supplier price lists'],
    detection: { stage: 'packaged', detectedAt: 'Jun 10', signal: 'Generic import pipeline; only 2 of 14 files reference BarrelHopper types.', artifacts: ['src/ingest/catalogue/**', 'fixtures/menus/*.pdf', 'contracts/item.ts'] },
  },
  'agent-pairing': {
    category: 'Specialized AI agents',
    origin: 'barrelhopper',
    useCases: ['Guided product selection', 'Conversational shopping'],
    detection: { stage: 'detected', detectedAt: 'Jun 11', signal: 'Agent prompt and tools stable for 6 releases; domain wording still embedded.', artifacts: ['src/agents/pairing/**', 'prompts/pairing.md'] },
  },
}

/** Estimated agent spend avoided per engineering hour not rebuilt. Simulated. */
export const SPEND_PER_HOUR_USD = 0.9

function lifecycleOf(c: RawCapability, d?: Detection): Lifecycle {
  if (d) return d.stage === 'qualified' ? 'qualified' : d.stage === 'under-qualification' ? 'under-qualification' : 'candidate'
  if (c.status === 'deprecated') return 'deprecated'
  if (c.qualification === 'failed') return 'candidate'
  if (c.status === 'candidate') return 'under-qualification'
  return 'qualified'
}

const SUITES = ['Contract tests', 'Security boundary', 'Regression suite', 'AI quality']

function evidenceOf(c: RawCapability): Evidence[] {
  return c.versions
    .filter((v) => v.qualification !== 'pending')
    .map((v, i) => {
      const h = [...(c.id + v.version)].reduce((n, ch) => n + ch.charCodeAt(0), 0)
      const total = 40 + (h % 110)
      const passed = v.qualification === 'qualified' ? total : v.qualification === 'conditional' ? total - 2 : total - 7
      return { run: `Q-${150 + (h % 90)}`, suite: SUITES[(h + i) % SUITES.length], passed, total, date: v.date, version: v.version }
    })
}

export const CAPABILITIES: Capability[] = [...BASE, ...ADDED].map((c) => {
  const m = META[c.id]
  return {
    ...c,
    category: m?.category ?? 'Frontend and backend foundations',
    origin: m?.origin ?? 'tallyroom',
    useCases: m?.useCases ?? [],
    detection: m?.detection,
    lifecycle: lifecycleOf(c, m?.detection),
    evidence: evidenceOf(c),
    spendAvoidedUsd: Math.round(c.effortAvoidedHours * SPEND_PER_HOUR_USD),
  }
})

function pkg(p: Pick<RawCapability, 'id' | 'name' | 'description' | 'version' | 'commit' | 'publicInterface' | 'requires' | 'integrations' | 'owner' | 'effortAvoidedHours' | 'projects' | 'status' | 'qualification'> & Partial<RawCapability>): RawCapability {
  return {
    category: '',
    repo: `buildsetgrow/pkg-${p.id}`,
    packages: [],
    config: [],
    security: 'Internal',
    limitations: [],
    architecture: [],
    usage: `import { ${p.publicInterface[0].split('(')[0].replace(/[<>/{}…\s]/g, '') || 'use'} } from '@bsg/pkg-${p.id}@${p.version}'`,
    versions: [{ version: p.version, commit: p.commit, date: '2025-06-10', note: 'Packaged release.', qualification: p.qualification }],
    agentRefs: [],
    ...p,
  }
}

// ── Lifecycle and pipeline language ───────────────────────────────────────────

export const LIFECYCLES: Lifecycle[] = ['candidate', 'under-qualification', 'qualified', 'deprecated']

export const LIFECYCLE_META: Record<Lifecycle, { label: string; tone: 'ok' | 'idle' | 'review' | 'accent' }> = {
  candidate: { label: 'Candidate', tone: 'accent' },
  'under-qualification': { label: 'Under qualification', tone: 'review' },
  qualified: { label: 'Qualified', tone: 'ok' },
  deprecated: { label: 'Deprecated', tone: 'idle' },
}

export const PIPELINE: { stage: PipelineStage; label: string }[] = [
  { stage: 'detected', label: 'Detected' },
  { stage: 'packaged', label: 'Packaged' },
  { stage: 'under-qualification', label: 'Under qualification' },
  { stage: 'qualified', label: 'Qualified' },
]

/** Where a project link goes: active projects open their command center, finished ones their archive record. */
export function projectRoute(id: string): Route {
  const p = PROJECTS.find((x) => x.id === id)
  return p && p.status !== 'completed' ? { name: 'project', projectId: id } : { name: 'closed-project', projectId: id }
}

// ── Local state for operator actions ──────────────────────────────────────────

type CapState = {
  overrides: Record<string, Partial<Capability>>
  log: { id: string; capabilityId: string; action: string; at: string }[]
}

export const capabilityStore = createStore<CapState>({ overrides: {}, log: [] })

export function useCapabilities(): Capability[] {
  const overrides = useStore(capabilityStore, (s) => s.overrides)
  return CAPABILITIES.map((c) => (overrides[c.id] ? { ...c, ...overrides[c.id] } : c))
}

export function updateCapability(id: string, patch: Partial<Capability>, action: string) {
  capabilityStore.set((s) => ({
    overrides: { ...s.overrides, [id]: { ...s.overrides[id], ...patch } },
    log: [{ id: `${id}-${s.log.length}`, capabilityId: id, action, at: 'Just now' }, ...s.log],
  }))
}

export const QUALIFICATION_META: Record<Qualification, { label: string; tone: 'ok' | 'warn' | 'err' | 'idle' | 'review' }> = {
  qualified: { label: 'Qualified', tone: 'ok' },
  conditional: { label: 'Conditional', tone: 'warn' },
  pending: { label: 'Qualification pending', tone: 'review' },
  failed: { label: 'Failed qualification', tone: 'err' },
}

export const CAP_STATUS_META: Record<CapabilityStatus, { label: string; tone: 'ok' | 'idle' | 'review' }> = {
  approved: { label: 'Approved for reuse', tone: 'ok' },
  candidate: { label: 'Candidate', tone: 'review' },
  deprecated: { label: 'Deprecated', tone: 'idle' },
}

export const PROJECT_NAME: Record<string, string> = {
  synq: 'Synq',
  thepmnow: 'ThePMNow',
  adaptihire: 'AdaptiHire',
  barrelhopper: 'BarrelHopper',
  harborline: 'Harborline',
  tallyroom: 'TallyRoom',
}
