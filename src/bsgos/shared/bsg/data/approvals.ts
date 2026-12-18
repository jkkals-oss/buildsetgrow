/** Human approvals, routine autonomous decisions and past decisions. All simulated. */

export type ApprovalCategory =
  | 'architecture'
  | 'scope'
  | 'design'
  | 'security'
  | 'budget'
  | 'qualification'
  | 'database'
  | 'release'

export const CATEGORY_LABEL: Record<ApprovalCategory, string> = {
  architecture: 'Architecture decisions',
  scope: 'Scope changes',
  design: 'Design deviations',
  security: 'Security exceptions',
  budget: 'Budget increases',
  qualification: 'Failed qualification',
  database: 'Database changes',
  release: 'Production releases',
}

export const CATEGORIES = Object.keys(CATEGORY_LABEL) as ApprovalCategory[]

export type Option = { id: string; label: string; detail: string; costUsd: number; hours: number }

export type Approval = {
  id: string
  projectId: string
  category: ApprovalCategory
  /** The decision required, phrased as what the operator authorizes. */
  title: string
  context: string
  requestedBy: string
  requestedAt: string
  /** What is waiting on this decision. Empty when nothing is blocked. */
  blocks: string
  recommended: Option
  alternatives: Option[]
  evidence: { label: string; ref: string }[]
  ifApprove: string
  ifReject: string
}

export const APPROVALS: Approval[] = [
  {
    id: 'APR-2041',
    projectId: 'thepmnow',
    category: 'qualification',
    title: 'Resolve 2 failed AI-quality assertions blocking release',
    context:
      'Independent evaluation of the weekly operations digest found unsupported claims in 4.1% of generated summaries against a 3.0% threshold. All other mandatory suites passed on commit 8c1e4f2.',
    requestedBy: 'Independent Qualification Engineer',
    requestedAt: '2025-06-12T10:52:00Z',
    blocks: 'Release candidate rc-0.9.0 and the production release',
    recommended: {
      id: 'correct',
      label: 'Authorize a bounded corrective assignment',
      detail: 'AI-07c: add citation grounding to the digest prompt and a deterministic claim-to-source check. Cap $18, 2 attempts, then re-run the AI quality suite only.',
      costUsd: 18,
      hours: 3,
    },
    alternatives: [
      {
        id: 'accept',
        label: 'Accept with a documented known limitation',
        detail: 'Release now with a visible “AI-generated, verify figures” notice on digests. Correct in v1.1.',
        costUsd: 0,
        hours: 0,
      },
      {
        id: 'threshold',
        label: 'Relax the threshold to 5.0% for this release',
        detail: 'Requires a standards exception recorded against QS-AI-02.',
        costUsd: 0,
        hours: 0,
      },
    ],
    evidence: [
      { label: 'AI quality suite run #14 — 2 of 38 assertions failed', ref: 'qual/thepmnow/ai-quality/run-14' },
      { label: 'Sample of 12 flagged digest summaries', ref: 'evidence/digest-unsupported-claims.jsonl' },
      { label: 'Evaluated commit', ref: '8c1e4f2 · release/rc-0.9.0' },
    ],
    ifApprove: 'Corrective assignment starts immediately on an isolated branch. Release re-qualifies in about 3 hours if the fix passes first time.',
    ifReject: 'Release stays blocked. The Product Manager will ask you to choose another path before any further spend.',
  },
  {
    id: 'APR-2040',
    projectId: 'thepmnow',
    category: 'budget',
    title: 'Raise authorized budget from $380 to $430',
    context:
      'Spend is at $341.75 (90%). Remaining work — the corrective assignment, re-qualification and release — is estimated at $71, which crosses the $380 hard stop.',
    requestedBy: 'Product Manager',
    requestedAt: '2025-06-12T10:58:00Z',
    blocks: 'Execution will hard-stop at $380',
    recommended: {
      id: 'raise-50',
      label: 'Authorize +$50 (new limit $430)',
      detail: 'Covers the estimate with $17 headroom. Warning threshold moves to $400.',
      costUsd: 50,
      hours: 0,
    },
    alternatives: [
      {
        id: 'raise-30',
        label: 'Authorize +$30 and defer the mobile browser suite',
        detail: 'Mobile experience suite runs after release instead of before it.',
        costUsd: 30,
        hours: -1,
      },
      {
        id: 'hold',
        label: 'Hold at $380',
        detail: 'Build pauses at the hard stop, about 6 hours before completion.',
        costUsd: 0,
        hours: 24,
      },
    ],
    evidence: [
      { label: 'Spend by workstream (AI intelligence is 41%)', ref: 'cost/thepmnow/by-workstream' },
      { label: 'Remaining-work estimate', ref: 'pm/thepmnow/forecast-2025-06-12T10:55Z' },
    ],
    ifApprove: 'Build continues to release without interruption.',
    ifReject: 'Build pauses at $380 and waits for a new limit or a scope reduction.',
  },
  {
    id: 'APR-2039',
    projectId: 'adaptihire',
    category: 'architecture',
    title: 'Approve candidate-matching architecture',
    context:
      'The Solution Architect proposes storing role and candidate embeddings in Supabase with pgvector, reusing the approved Semantic Search capability, rather than adding an external vector service.',
    requestedBy: 'Solution Architect',
    requestedAt: '2025-06-12T09:41:00Z',
    blocks: 'Backend, Database, AI intelligence and Frontend workstreams (4 queued)',
    recommended: {
      id: 'pgvector',
      label: 'pgvector in Supabase + Semantic Search v2.3.1',
      detail: 'One datastore, row-level security applies to embeddings, ~9 hours of implementation avoided by reuse.',
      costUsd: 0,
      hours: 0,
    },
    alternatives: [
      {
        id: 'pinecone',
        label: 'External vector service (Pinecone)',
        detail: 'Faster at >5M vectors, which AdaptiHire will not reach in year one. New integration and a second security boundary.',
        costUsd: 22,
        hours: 4,
      },
    ],
    evidence: [
      { label: 'Architecture decision record ADR-003', ref: 'docs/adr/003-candidate-matching.md' },
      { label: 'Semantic Search capability v2.3.1 — qualified', ref: 'capabilities/semantic-search@2.3.1' },
      { label: 'Load estimate: 180K candidates, 2.4K roles', ref: 'pm/adaptihire/volume-model' },
    ],
    ifApprove: 'Four queued workstreams activate within minutes. Estimated completion holds at Jun 14.',
    ifReject: 'Architect drafts a revised proposal (~40 min, ~$4). Downstream work stays queued.',
  },
  {
    id: 'APR-2038',
    projectId: 'adaptihire',
    category: 'security',
    title: 'Retain parsed résumé text for 90 days (standard SEC-04 allows 30)',
    context:
      'Recruiters re-run matching when a role is reopened, typically within 60–90 days. Without retention, résumés must be re-ingested.',
    requestedBy: 'Security Engineer',
    requestedAt: '2025-06-12T09:12:00Z',
    blocks: '',
    recommended: {
      id: 'conditional',
      label: 'Approve with conditions',
      detail: 'Encrypt at rest, column-level RLS limited to the owning recruiter team, automatic purge job at 90 days, audit every read.',
      costUsd: 6,
      hours: 1,
    },
    alternatives: [
      {
        id: 'embeddings-only',
        label: 'Keep 30 days; retain embeddings only',
        detail: 'Matching still works; recruiters cannot view the original text after 30 days.',
        costUsd: 0,
        hours: 0,
      },
    ],
    evidence: [
      { label: 'Engineering standard SEC-04 (data retention)', ref: 'standards/SEC-04@v3' },
      { label: 'Recruiter workflow notes from PRD §4.2', ref: 'prd/adaptihire.pdf#4.2' },
    ],
    ifApprove: 'Exception recorded against SEC-04 with an expiry review on Dec 12.',
    ifReject: 'Ingestion keeps the 30-day purge. No change to cost or timeline.',
  },
  {
    id: 'APR-2037',
    projectId: 'adaptihire',
    category: 'database',
    title: 'Apply migration 0003: candidates, roles, match_scores',
    context: 'Three new tables with row-level security and a pgvector index. Applies to development and staging only; production is unaffected.',
    requestedBy: 'Database Engineer',
    requestedAt: '2025-06-12T08:30:00Z',
    blocks: 'Backend services workstream',
    recommended: {
      id: 'apply',
      label: 'Apply to development and staging',
      detail: 'Reversible with down-migration 0003_down.sql. Schema reference updated in the same change.',
      costUsd: 0,
      hours: 0,
    },
    alternatives: [
      {
        id: 'dev-only',
        label: 'Apply to development only',
        detail: 'Staging waits until architecture is approved.',
        costUsd: 0,
        hours: 2,
      },
    ],
    evidence: [
      { label: 'Migration diff', ref: 'supabase/migrations/0003_matching.sql' },
      { label: 'RLS policy tests — 14 of 14 passed', ref: 'tests/db/rls_matching.test.sql' },
    ],
    ifApprove: 'Migration runs on development and staging; history is preserved.',
    ifReject: 'Database Engineer revises the migration; backend stays queued.',
  },
  {
    id: 'APR-2036',
    projectId: 'synq',
    category: 'scope',
    title: 'Defer multi-currency receipt splitting to v1.1',
    context:
      'Splitting a single receipt across travellers in different currencies needs a rounding policy the PRD does not define. Everything else in expense capture is on track.',
    requestedBy: 'Product Manager',
    requestedAt: '2025-06-12T07:48:00Z',
    blocks: 'BE-09 and FE-11 (expense splitting)',
    recommended: {
      id: 'defer',
      label: 'Defer to v1.1 and ship single-currency splitting',
      detail: 'Removes 2 assignments and acceptance criterion AC-17 from this release.',
      costUsd: -24,
      hours: -5,
    },
    alternatives: [
      {
        id: 'banker',
        label: 'Keep in scope with banker’s rounding to the payer’s currency',
        detail: 'Product Manager writes the rule into the contract; Backend implements it.',
        costUsd: 26,
        hours: 6,
      },
    ],
    evidence: [
      { label: 'PRD §6.3 expense splitting', ref: 'prd/synq.pdf#6.3' },
      { label: 'Open question log Q-12', ref: 'pm/synq/questions#Q-12' },
    ],
    ifApprove: 'AC-17 moves to the v1.1 backlog. Delivery moves earlier by about 5 hours.',
    ifReject: 'Expense splitting stays blocked until a rounding policy is provided.',
  },
  {
    id: 'APR-2035',
    projectId: 'synq',
    category: 'design',
    title: 'Accept vertical itinerary timeline on mobile',
    context:
      'The approved prototype uses horizontal day scrolling. On trips over 9 days it drops below 50 fps on mid-range Android. The Frontend Engineer proposes a virtualized vertical list below 640px only.',
    requestedBy: 'Design Integration Engineer',
    requestedAt: '2025-06-11T22:15:00Z',
    blocks: '',
    recommended: {
      id: 'accept',
      label: 'Accept the deviation below 640px',
      detail: 'Desktop keeps the prototype layout exactly.',
      costUsd: 0,
      hours: 0,
    },
    alternatives: [
      {
        id: 'match',
        label: 'Match the prototype and optimise rendering',
        detail: 'Windowed horizontal scroller; performance risk remains on older devices.',
        costUsd: 14,
        hours: 3,
      },
    ],
    evidence: [
      { label: 'Prototype frame: Itinerary / Mobile', ref: 'magicpatterns://synq/itinerary-mobile' },
      { label: 'Performance trace, Pixel 6a, 14-day trip', ref: 'evidence/synq/itinerary-trace.json' },
      { label: 'Preview', ref: 'synq-git-fe-itinerary-bsg.vercel.app' },
    ],
    ifApprove: 'Recorded as an approved design deviation; qualification checks against it.',
    ifReject: 'Frontend implements the windowed scroller as an additional assignment.',
  },
  {
    id: 'APR-2034',
    projectId: 'barrelhopper',
    category: 'release',
    title: 'Release 1.0.2 to production',
    context:
      'Patch for the allergen filter returning dishes tagged “may contain”. Qualified on staging; no database changes.',
    requestedBy: 'Release Engineer',
    requestedAt: '2025-06-12T11:05:00Z',
    blocks: 'Production deployment',
    recommended: {
      id: 'release',
      label: 'Release to production now',
      detail: 'Instant rollback to 1.0.1 is prepared on Vercel.',
      costUsd: 0,
      hours: 0,
    },
    alternatives: [
      {
        id: 'window',
        label: 'Release in tonight’s 22:00 UTC window',
        detail: 'Lower traffic; affected users keep the incorrect filter until then.',
        costUsd: 0,
        hours: 10,
      },
    ],
    evidence: [
      { label: 'Qualification: 6 of 6 mandatory suites passed', ref: 'qual/barrelhopper/rc-1.0.2' },
      { label: 'Security disposition: no new findings', ref: 'sec/barrelhopper/rc-1.0.2' },
      { label: 'Integrated commit', ref: 'a47d9b0 · release/1.0.2' },
    ],
    ifApprove: 'Production deploys in ~3 minutes; smoke tests run automatically.',
    ifReject: 'Release candidate stays on staging.',
  },
]

/** Routine decisions the system took on its own, within policy. Shown for awareness only. */
export type AutoDecision = { id: string; projectId: string; at: string; actor: string; summary: string; policy: string }

export const AUTONOMOUS: AutoDecision[] = [
  { id: 'AUTO-881', projectId: 'synq', at: '2025-06-12T11:18:00Z', actor: 'Product Manager', summary: 'Activated INT-02 (Amadeus fare sync) after BE-04 contract was accepted.', policy: 'Dependency satisfied · ORC-01' },
  { id: 'AUTO-880', projectId: 'synq', at: '2025-06-12T11:02:00Z', actor: 'Product Manager', summary: 'Routed FE-07 (settings form) to an economical model.', policy: 'Model routing · low complexity' },
  { id: 'AUTO-879', projectId: 'thepmnow', at: '2025-06-12T10:40:00Z', actor: 'Product Manager', summary: 'Retried BE-12 once after a flaky integration test; second run passed.', policy: 'Retry policy · max 2' },
  { id: 'AUTO-878', projectId: 'adaptihire', at: '2025-06-12T09:05:00Z', actor: 'Solution Architect', summary: 'Referenced Authentication & Authorization v3.2.0 instead of building auth.', policy: 'Capability reuse · CAP-01' },
  { id: 'AUTO-877', projectId: 'synq', at: '2025-06-12T08:51:00Z', actor: 'Product Manager', summary: 'Returned FE-06 for correction: full-file rewrite of 1,240 lines where a targeted change was required.', policy: 'Execution rule EX-02' },
  { id: 'AUTO-876', projectId: 'thepmnow', at: '2025-06-12T07:30:00Z', actor: 'Product Manager', summary: 'Excluded 3 historical evaluation reports from AI-07 context (saved ~182K tokens).', policy: 'Context management · CTX-05' },
]

export type Outcome = 'approved' | 'rejected' | 'revision'

export type HistoryEntry = {
  id: string
  projectId: string
  category: ApprovalCategory
  title: string
  outcome: Outcome
  choice: string
  note?: string
  decidedAt: string
}

export const HISTORY: HistoryEntry[] = [
  { id: 'APR-2031', projectId: 'synq', category: 'architecture', title: 'Approve Synq service boundaries and API contracts v1', outcome: 'approved', choice: 'Recommended: 4 services, shared trip contract', decidedAt: '2025-06-11T09:20:00Z' },
  { id: 'APR-2029', projectId: 'thepmnow', category: 'database', title: 'Apply migration 0007: incident_timeline', outcome: 'approved', choice: 'Development and staging', decidedAt: '2025-06-11T16:02:00Z' },
  { id: 'APR-2027', projectId: 'thepmnow', category: 'scope', title: 'Add Slack digest delivery to v1', outcome: 'rejected', choice: '—', note: 'Email only for v1. Slack in v1.1.', decidedAt: '2025-06-10T18:44:00Z' },
  { id: 'APR-2024', projectId: 'barrelhopper', category: 'release', title: 'Release 1.0.0 to production', outcome: 'approved', choice: 'Release now', decidedAt: '2025-06-09T18:20:00Z' },
  { id: 'APR-2022', projectId: 'barrelhopper', category: 'design', title: 'Replace map pins with list on small screens', outcome: 'revision', choice: '—', note: 'Keep the map, collapse it to 40% height.', decidedAt: '2025-06-09T11:10:00Z' },
]
