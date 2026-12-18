/**
 * Command center context per active project: the approved PRD and prototype,
 * and how the build plan maps onto the reusable package registry.
 * Every value here is SIMULATED demonstration data.
 */

/** How a package in the registry meets a PRD need. */
export type PackageMatch = 'reuse' | 'extend' | 'new'

export const MATCH_META: Record<PackageMatch, { label: string; short: string; tone: 'ok' | 'review' | 'accent' }> = {
  reuse: { label: 'Reused as is', short: 'Reuse', tone: 'ok' },
  extend: { label: 'Configured or extended', short: 'Extend', tone: 'review' },
  new: { label: 'New engineering', short: 'New', tone: 'accent' },
}

export type PlannedPackage = {
  /** Registry id when the package exists; absent for new engineering. */
  capabilityId?: string
  name: string
  version?: string
  match: PackageMatch
  /** The PRD need it answers. */
  need: string
  /** Assignment that consumes or produces it. */
  assignment?: string
  /** Estimated engineering hours: avoided for reuse/extend, required for new. */
  hours: number
  note?: string
  /** New engineering expected to become a reusable package candidate on close. */
  candidate?: boolean
}

export type ProjectContext = {
  prd: {
    version: string
    approvedAt: string
    approvedBy: string
    summary: string
    requirements: number
    criteria: number
    inScope: string[]
    deferred: string[]
  }
  prototype: { source: string; screens: number; url: string; deviations: number }
  packages: PlannedPackage[]
}

const CONTEXT: Record<string, ProjectContext> = {
  synq: {
    prd: {
      version: 'v3',
      approvedAt: '2025-06-11T07:50:00Z',
      approvedBy: 'Jordan Mercer',
      summary: 'Synq watches a traveller’s card spend and upcoming trips, then recommends the cheapest way to pay and book within their reward programmes.',
      requirements: 18,
      criteria: 42,
      inScope: ['Receipt forwarding and extraction', 'Card rewards optimisation', 'Fare watch with savings alerts', 'Trip timeline on web and mobile'],
      deferred: ['Multi-currency receipt splitting (v1.1)', 'Loyalty points page (rejected, not in PRD)'],
    },
    prototype: { source: 'Magic Patterns', screens: 9, url: 'magicpatterns.com/c/synq-v3', deviations: 1 },
    packages: [
      { capabilityId: 'auth-rbac', name: 'Supabase Auth + Role Policies', version: '3.2.1', match: 'reuse', need: 'Sign-in and household roles', assignment: 'be-02', hours: 22 },
      { capabilityId: 'db-persistence', name: 'Supabase Persistence Kit', version: '4.0.2', match: 'reuse', need: 'Core schema and migrations', assignment: 'db-01', hours: 16 },
      { capabilityId: 'audit-log', name: 'Audit Log', version: '1.5.1', match: 'reuse', need: 'Change history on payment choices', hours: 6 },
      { capabilityId: 'ai-spend', name: 'AI Expenditure Guard', version: '2.2.0', match: 'reuse', need: 'Per-request model spend caps', assignment: 'ai-01', hours: 8 },
      { capabilityId: 'evals', name: 'Eval & Regression Harness', version: '1.7.1', match: 'reuse', need: 'Qualification of extraction and scoring', assignment: 'qa-01', hours: 12 },
      { capabilityId: 'email-ingest', name: 'Inbound Email Ingestion', version: '1.6.0', match: 'extend', need: 'Receipt forwarding address per user', assignment: 'int-03', hours: 9, note: 'Configure per-user aliases; add travel-vendor sender rules.' },
      { capabilityId: 'extract', name: 'Schema-Bound Extraction', version: '1.9.2', match: 'extend', need: 'Receipt line items and merchant', assignment: 'ai-01', hours: 11, note: 'New receipt schema; no engine change.' },
      { capabilityId: 'notify', name: 'Notification Service', version: '1.3.0', match: 'extend', need: 'Savings alerts', assignment: 'fe-06', hours: 5, note: 'Adds a push channel template.' },
      { name: 'Card Rewards Rules', match: 'new', need: 'Points value per card and merchant category', assignment: 'be-03', hours: 14, candidate: true, note: 'Expected to qualify as a package on close.' },
      { capabilityId: 'optimizer', name: 'Constrained Cost Optimizer', version: '0.6.2', match: 'new', need: 'Fare and payment optimisation', assignment: 'be-05', hours: 18, candidate: true, note: 'Candidate package matured inside this build; under qualification.' },
      { name: 'Amadeus Fare Sync', match: 'new', need: 'Live fares for watched trips', assignment: 'int-02', hours: 10, note: 'Vendor-specific; not expected to be reusable.' },
    ],
  },
  thepmnow: {
    prd: {
      version: 'v2',
      approvedAt: '2025-06-10T12:30:00Z',
      approvedBy: 'Jordan Mercer',
      summary: 'ThePMNow turns project status reports, tickets and incidents into a weekly operations digest with sourced claims.',
      requirements: 14,
      criteria: 33,
      inScope: ['Status report ingestion', 'Weekly digest with citations', 'Decision log', 'Email delivery'],
      deferred: ['Slack digest delivery (v1.1)'],
    },
    prototype: { source: 'Magic Patterns', screens: 6, url: 'magicpatterns.com/c/thepmnow-v2', deviations: 0 },
    packages: [
      { capabilityId: 'auth-rbac', name: 'Supabase Auth + Role Policies', version: '3.2.1', match: 'reuse', need: 'Workspace sign-in', hours: 22 },
      { capabilityId: 'db-persistence', name: 'Supabase Persistence Kit', version: '4.0.2', match: 'reuse', need: 'Schema and migrations', hours: 16 },
      { capabilityId: 'workflow', name: 'Durable Workflow Runner', version: '2.0.3', match: 'reuse', need: 'Weekly digest job', assignment: 'be-03', hours: 12 },
      { capabilityId: 'decisions', name: 'Decision & Evidence Register', version: '1.1.2', match: 'reuse', need: 'Decision log', assignment: 'be-06', hours: 10 },
      { capabilityId: 'evals', name: 'Eval & Regression Harness', version: '1.7.1', match: 'reuse', need: 'Digest quality gates', hours: 12 },
      { capabilityId: 'doc-ingest', name: 'Document Ingestion Pipeline', version: '2.1.4', match: 'extend', need: 'Status report uploads', hours: 7, note: 'Adds DOCX table handling.' },
      { capabilityId: 'extract', name: 'Schema-Bound Extraction', version: '1.8.0', match: 'extend', need: 'Status, risk and owner fields', assignment: 'ai-03', hours: 9 },
      { name: 'Grounded Digest Writer', match: 'new', need: 'Summaries with claim-to-source citations', assignment: 'ai-07', hours: 16, candidate: true, note: 'Failing AI-quality gate; correction pending.' },
    ],
  },
  adaptihire: {
    prd: {
      version: 'v2',
      approvedAt: '2025-06-12T06:40:00Z',
      approvedBy: 'Jordan Mercer',
      summary: 'AdaptiHire parses résumés, matches candidates to open roles and routes offers through approval.',
      requirements: 16,
      criteria: 38,
      inScope: ['Résumé parsing', 'Candidate-to-role matching', 'Pipeline stages', 'Offer approvals'],
      deferred: ['Candidate self-scheduling (rejected, not in PRD)'],
    },
    prototype: { source: 'Magic Patterns', screens: 7, url: 'magicpatterns.com/c/adaptihire-v2', deviations: 0 },
    packages: [
      { capabilityId: 'auth-rbac', name: 'Supabase Auth + Role Policies', version: '3.2.1', match: 'reuse', need: 'Recruiter and hiring-manager roles', assignment: 'sec-01', hours: 22 },
      { capabilityId: 'workflow', name: 'Durable Workflow Runner', version: '2.0.3', match: 'reuse', need: 'Pipeline stages', assignment: 'be-01', hours: 12 },
      { capabilityId: 'approvals', name: 'Human Approval Gate', version: '1.4.0', match: 'reuse', need: 'Offer approvals', assignment: 'be-04', hours: 9 },
      { capabilityId: 'audit-log', name: 'Audit Log', version: '1.5.1', match: 'reuse', need: 'Hiring decision audit', hours: 6 },
      { capabilityId: 'doc-ingest', name: 'Document Ingestion Pipeline', version: '2.1.4', match: 'extend', need: 'Résumé uploads', assignment: 'ai-02', hours: 14, note: 'Awaiting architecture approval APR-2039.' },
      { capabilityId: 'semantic-search', name: 'pgvector Semantic Search', version: '2.3.0', match: 'extend', need: 'Candidate-to-role matching', hours: 11, note: 'Awaiting architecture approval APR-2039.' },
      { name: 'Match Scoring Model', match: 'new', need: 'Explainable fit score per role', hours: 15, candidate: true },
    ],
  },
}

const FALLBACK: ProjectContext = {
  prd: {
    version: 'v1',
    approvedAt: '2025-06-12T11:00:00Z',
    approvedBy: 'Jordan Mercer',
    summary: 'PRD approved at intake. Requirements are being mapped against the package registry.',
    requirements: 0,
    criteria: 0,
    inScope: [],
    deferred: [],
  },
  prototype: { source: 'Magic Patterns', screens: 0, url: 'magicpatterns.com', deviations: 0 },
  packages: [],
}

export const contextFor = (projectId: string): ProjectContext => CONTEXT[projectId] ?? FALLBACK
