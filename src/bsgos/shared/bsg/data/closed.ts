import { createStore, useStore } from '../store'
import type { Phase } from './projects'

/**
 * Archive of completed builds. SIMULATED: every figure, commit, deployment and
 * decision here is demonstration data, not a record of real engineering activity.
 * Package ids match the Reusable Packages registry (data/capabilities.ts).
 */

export type PackageState = 'candidate' | 'qualifying' | 'qualified' | 'deprecated'

export const PACKAGE_STATE: Record<PackageState, { label: string; tone: 'idle' | 'review' | 'ok' | 'err' }> = {
  candidate: { label: 'Candidate', tone: 'idle' },
  qualifying: { label: 'Under qualification', tone: 'review' },
  qualified: { label: 'Qualified', tone: 'ok' },
  deprecated: { label: 'Deprecated', tone: 'err' },
}

export type Requirement = { id: string; text: string; priority: 'Must' | 'Should'; verified: boolean }

export type ConsumedPackage = { packageId: string; name: string; version: string; use: 'As-is' | 'Configured' | 'Extended' }
export type ProducedPackage = { packageId: string; name: string; version: string; state: PackageState; summary: string }

export type ClosedProject = {
  id: string
  name: string
  domain: string
  summary: string
  startedAt: string
  closedAt: string
  durationHours: number
  budgetUsd: number
  spentUsd: number
  prd: { version: string; approvedBy: string; approvedAt: string; prototype: string; requirements: Requirement[] }
  deployment: { url: string; host: string; region: string; deploymentId: string; deployedAt: string; status: 'Live' | 'Retired' }
  repo: { slug: string; branch: string; tag: string; commit: string; mergedPrs: number }
  release: { version: string; approvedBy: string; notes: string[] }
  qualification: { reportId: string; suites: { name: string; passed: number; total: number }[]; waivers: string[] }
  spend: { label: string; usd: number }[]
  phases: { phase: Phase; hours: number }[]
  consumed: ConsumedPackage[]
  produced: ProducedPackage[]
  decisions: { date: string; title: string; decision: string; by: string }[]
}

export const CLOSED_PROJECTS: ClosedProject[] = [
  {
    id: 'barrelhopper',
    name: 'BarrelHopper',
    domain: 'Food and beverage recommendations',
    summary: 'Bourbon and whiskey discovery with taste-profile recommendations and venue lookup.',
    startedAt: '2025-06-08T10:00:00Z',
    closedAt: '2025-06-09T18:20:00Z',
    durationHours: 32.3,
    budgetUsd: 300,
    spentUsd: 247.9,
    prd: {
      version: 'PRD v1.3',
      approvedBy: 'Dana Whitfield',
      approvedAt: '2025-06-08T09:20:00Z',
      prototype: 'Magic Patterns prototype · 9 screens',
      requirements: [
        { id: 'BH-R01', text: 'Visitors build a taste profile from 6 questions in under two minutes', priority: 'Must', verified: true },
        { id: 'BH-R02', text: 'Recommend 10 bottles ranked by profile match with a reason for each', priority: 'Must', verified: true },
        { id: 'BH-R03', text: 'Search bottles by name, distillery or flavour note', priority: 'Must', verified: true },
        { id: 'BH-R04', text: 'Show nearby venues stocking a bottle', priority: 'Should', verified: true },
        { id: 'BH-R05', text: 'Save bottles to a personal shelf after sign-in', priority: 'Should', verified: true },
      ],
    },
    deployment: { url: 'barrelhopper.vercel.app', host: 'Vercel', region: 'iad1', deploymentId: 'dpl_8Hq2nV4xT', deployedAt: '2025-06-09T18:05:00Z', status: 'Live' },
    repo: { slug: 'buildsetgrow/barrelhopper', branch: 'main', tag: 'v1.0.0', commit: 'a41f9c2e7b0d', mergedPrs: 38 },
    release: { version: 'v1.0.0', approvedBy: 'Dana Whitfield', notes: ['Taste-profile onboarding and ranked recommendations', 'Bottle search across 2,140 catalogued bottles', 'Venue lookup by postcode'] },
    qualification: {
      reportId: 'QR-0612',
      suites: [
        { name: 'Functional acceptance', passed: 46, total: 46 },
        { name: 'Recommendation relevance evals', passed: 118, total: 120 },
        { name: 'Accessibility (WCAG 2.2 AA)', passed: 31, total: 31 },
        { name: 'Security baseline', passed: 22, total: 22 },
      ],
      waivers: ['2 relevance evals below threshold for rare single-cask bottles; accepted as known limitation'],
    },
    spend: [
      { label: 'Model inference', usd: 158.4 },
      { label: 'Agent compute', usd: 41.2 },
      { label: 'CI and preview environments', usd: 26.8 },
      { label: 'Evaluation runs', usd: 21.5 },
    ],
    phases: [
      { phase: 'intake', hours: 1.2 },
      { phase: 'architecture', hours: 3.1 },
      { phase: 'engineering', hours: 17.4 },
      { phase: 'integration', hours: 4.6 },
      { phase: 'qualification', hours: 4.8 },
      { phase: 'release', hours: 1.2 },
    ],
    consumed: [
      { packageId: 'auth-rbac', name: 'Supabase Auth + Role Policies', version: '3.1.0', use: 'Configured' },
      { packageId: 'semantic-search', name: 'pgvector Semantic Search', version: '1.4.0', use: 'As-is' },
      { packageId: 'workflow', name: 'Durable Workflow Runner', version: '2.0.3', use: 'As-is' },
      { packageId: 'ai-spend', name: 'AI Expenditure Guard', version: '1.2.0', use: 'As-is' },
      { packageId: 'evals', name: 'Eval & Regression Harness', version: '2.1.0', use: 'Extended' },
      { packageId: 'db-persistence', name: 'Supabase Persistence Kit', version: '1.6.2', use: 'As-is' },
      { packageId: 'audit-log', name: 'Audit Log', version: '1.1.0', use: 'As-is' },
    ],
    produced: [
      { packageId: 'recs', name: 'Recommendation Engine', version: '1.0.0', state: 'qualified', summary: 'Profile-to-item ranking with per-result explanations' },
      { packageId: 'notify', name: 'Notification Service', version: '1.3.0', state: 'qualifying', summary: 'Extended with digest scheduling; new minor version submitted' },
    ],
    decisions: [
      { date: '2025-06-08T09:20:00Z', title: 'PRD approved', decision: 'Approved PRD v1.3 and prototype as build baseline', by: 'Dana Whitfield' },
      { date: '2025-06-08T13:10:00Z', title: 'Venue data source', decision: 'Use licensed venue feed instead of scraping; +$18 budget', by: 'Dana Whitfield' },
      { date: '2025-06-09T15:40:00Z', title: 'Relevance waiver', decision: 'Accepted 2 failing evals for rare bottles as a known limitation', by: 'Marcus Lee' },
      { date: '2025-06-09T17:55:00Z', title: 'Release approved', decision: 'Promoted v1.0.0 to production', by: 'Dana Whitfield' },
    ],
  },
  {
    id: 'quotecraft',
    name: 'QuoteCraft',
    domain: 'Contractor quoting',
    summary: 'Turns site photos and measurements into priced, margin-optimised quotes for trade contractors.',
    startedAt: '2025-05-26T08:30:00Z',
    closedAt: '2025-05-27T18:45:00Z',
    durationHours: 34.3,
    budgetUsd: 360,
    spentUsd: 301.4,
    prd: {
      version: 'PRD v2.0',
      approvedBy: 'Dana Whitfield',
      approvedAt: '2025-05-26T08:00:00Z',
      prototype: 'Magic Patterns prototype · 12 screens',
      requirements: [
        { id: 'QC-R01', text: 'Create a quote from job type, measurements and optional photos', priority: 'Must', verified: true },
        { id: 'QC-R02', text: 'Price materials and labour from the contractor’s rate card', priority: 'Must', verified: true },
        { id: 'QC-R03', text: 'Suggest a margin that keeps win probability above 40%', priority: 'Must', verified: true },
        { id: 'QC-R04', text: 'Send quotes as branded PDF and e-signature link', priority: 'Must', verified: true },
        { id: 'QC-R05', text: 'Record why a quote was won or lost', priority: 'Should', verified: true },
        { id: 'QC-R06', text: 'Sync accepted quotes to QuickBooks', priority: 'Should', verified: false },
      ],
    },
    deployment: { url: 'quotecraft.buildsetgrow.app', host: 'Vercel', region: 'iad1', deploymentId: 'dpl_3Ka9wQ1mR', deployedAt: '2025-05-27T18:30:00Z', status: 'Live' },
    repo: { slug: 'buildsetgrow/quotecraft', branch: 'main', tag: 'v1.1.0', commit: '7c2e04b91fa3', mergedPrs: 44 },
    release: { version: 'v1.1.0', approvedBy: 'Dana Whitfield', notes: ['Quote builder with rate-card pricing', 'Margin suggestion with win-probability estimate', 'E-signature delivery'] },
    qualification: {
      reportId: 'QR-0588',
      suites: [
        { name: 'Functional acceptance', passed: 52, total: 54 },
        { name: 'Pricing accuracy regression', passed: 200, total: 200 },
        { name: 'Accessibility (WCAG 2.2 AA)', passed: 28, total: 28 },
        { name: 'Security baseline', passed: 22, total: 22 },
      ],
      waivers: ['QuickBooks sync (QC-R06) deferred to a later change request'],
    },
    spend: [
      { label: 'Model inference', usd: 172.6 },
      { label: 'Agent compute', usd: 58.9 },
      { label: 'CI and preview environments', usd: 34.1 },
      { label: 'Evaluation runs', usd: 35.8 },
    ],
    phases: [
      { phase: 'intake', hours: 1.4 },
      { phase: 'architecture', hours: 3.6 },
      { phase: 'engineering', hours: 18.2 },
      { phase: 'integration', hours: 5.1 },
      { phase: 'qualification', hours: 4.7 },
      { phase: 'release', hours: 1.3 },
    ],
    consumed: [
      { packageId: 'auth-rbac', name: 'Supabase Auth + Role Policies', version: '3.0.2', use: 'Configured' },
      { packageId: 'doc-ingest', name: 'Document Ingestion Pipeline', version: '1.2.0', use: 'Configured' },
      { packageId: 'extract', name: 'Schema-Bound Extraction', version: '2.0.0', use: 'Extended' },
      { packageId: 'approvals', name: 'Human Approval Gate', version: '1.1.0', use: 'As-is' },
      { packageId: 'db-persistence', name: 'Supabase Persistence Kit', version: '1.6.0', use: 'As-is' },
      { packageId: 'audit-log', name: 'Audit Log', version: '1.1.0', use: 'As-is' },
    ],
    produced: [
      { packageId: 'optimizer', name: 'Constrained Cost Optimizer', version: '1.0.0', state: 'qualified', summary: 'Margin and price optimisation under business constraints' },
      { packageId: 'decisions', name: 'Decision & Evidence Register', version: '1.0.0', state: 'qualified', summary: 'Captures outcomes and reasons against any record' },
    ],
    decisions: [
      { date: '2025-05-26T08:00:00Z', title: 'PRD approved', decision: 'Approved PRD v2.0 and prototype as build baseline', by: 'Dana Whitfield' },
      { date: '2025-05-27T11:20:00Z', title: 'QuickBooks deferral', decision: 'Deferred QC-R06; OAuth review not completed in window', by: 'Dana Whitfield' },
      { date: '2025-05-27T18:20:00Z', title: 'Release approved', decision: 'Promoted v1.1.0 to production with one deferred requirement', by: 'Dana Whitfield' },
    ],
  },
  {
    id: 'fieldnote',
    name: 'Fieldnote',
    domain: 'Site inspection reporting',
    summary: 'Mobile inspection checklists that produce signed-off compliance reports.',
    startedAt: '2025-05-07T13:00:00Z',
    closedAt: '2025-05-09T03:10:00Z',
    durationHours: 38.2,
    budgetUsd: 400,
    spentUsd: 352.1,
    prd: {
      version: 'PRD v1.1',
      approvedBy: 'Marcus Lee',
      approvedAt: '2025-05-07T12:30:00Z',
      prototype: 'Magic Patterns prototype · 8 screens',
      requirements: [
        { id: 'FN-R01', text: 'Inspectors complete checklists offline on a phone', priority: 'Must', verified: true },
        { id: 'FN-R02', text: 'Attach photos and annotations to any checklist item', priority: 'Must', verified: true },
        { id: 'FN-R03', text: 'Supervisors approve or return reports with comments', priority: 'Must', verified: true },
        { id: 'FN-R04', text: 'Notify site owners when a report is signed off', priority: 'Must', verified: true },
        { id: 'FN-R05', text: 'Role-based access per organisation and site', priority: 'Must', verified: true },
      ],
    },
    deployment: { url: 'fieldnote.buildsetgrow.app', host: 'Vercel', region: 'lhr1', deploymentId: 'dpl_Vb72pLs0e', deployedAt: '2025-05-09T02:55:00Z', status: 'Live' },
    repo: { slug: 'buildsetgrow/fieldnote', branch: 'main', tag: 'v1.0.2', commit: 'e90b3d14c6a8', mergedPrs: 41 },
    release: { version: 'v1.0.2', approvedBy: 'Marcus Lee', notes: ['Offline checklists with photo capture', 'Supervisor approval flow', 'Owner notifications on sign-off'] },
    qualification: {
      reportId: 'QR-0541',
      suites: [
        { name: 'Functional acceptance', passed: 39, total: 39 },
        { name: 'Offline sync regression', passed: 64, total: 64 },
        { name: 'Accessibility (WCAG 2.2 AA)', passed: 30, total: 30 },
        { name: 'Security baseline', passed: 22, total: 22 },
      ],
      waivers: [],
    },
    spend: [
      { label: 'Model inference', usd: 184.0 },
      { label: 'Agent compute', usd: 77.3 },
      { label: 'CI and preview environments', usd: 52.6 },
      { label: 'Evaluation runs', usd: 38.2 },
    ],
    phases: [
      { phase: 'intake', hours: 1.5 },
      { phase: 'architecture', hours: 4.2 },
      { phase: 'engineering', hours: 21.0 },
      { phase: 'integration', hours: 5.4 },
      { phase: 'qualification', hours: 4.9 },
      { phase: 'release', hours: 1.2 },
    ],
    consumed: [
      { packageId: 'db-persistence', name: 'Supabase Persistence Kit', version: '1.5.1', use: 'As-is' },
      { packageId: 'workflow', name: 'Durable Workflow Runner', version: '2.0.1', use: 'Configured' },
      { packageId: 'audit-log', name: 'Audit Log', version: '1.0.4', use: 'As-is' },
      { packageId: 'evals', name: 'Eval & Regression Harness', version: '2.0.0', use: 'As-is' },
    ],
    produced: [
      { packageId: 'auth-rbac', name: 'Supabase Auth + Role Policies', version: '3.0.0', state: 'qualified', summary: 'Replaced the Clerk adapter with org-scoped RLS roles' },
      { packageId: 'approvals', name: 'Human Approval Gate', version: '1.0.0', state: 'qualified', summary: 'Approve / return with comments on any workflow step' },
      { packageId: 'notify', name: 'Notification Service', version: '1.0.0', state: 'qualified', summary: 'Email and in-app notifications with templates' },
    ],
    decisions: [
      { date: '2025-05-07T12:30:00Z', title: 'PRD approved', decision: 'Approved PRD v1.1 and prototype as build baseline', by: 'Marcus Lee' },
      { date: '2025-05-07T17:45:00Z', title: 'Auth replacement', decision: 'Build new Supabase role package rather than extend Clerk adapter', by: 'Marcus Lee' },
      { date: '2025-05-09T02:40:00Z', title: 'Release approved', decision: 'Promoted v1.0.2 to production', by: 'Marcus Lee' },
    ],
  },
  {
    id: 'claimpilot',
    name: 'ClaimPilot',
    domain: 'Insurance claims intake',
    summary: 'Reads claim documents, extracts structured fields and routes claims to adjusters.',
    startedAt: '2025-04-20T09:00:00Z',
    closedAt: '2025-04-22T07:00:00Z',
    durationHours: 46.0,
    budgetUsd: 480,
    spentUsd: 497.6,
    prd: {
      version: 'PRD v1.4',
      approvedBy: 'Dana Whitfield',
      approvedAt: '2025-04-20T08:15:00Z',
      prototype: 'Magic Patterns prototype · 10 screens',
      requirements: [
        { id: 'CP-R01', text: 'Ingest claim PDFs, images and emails into one claim record', priority: 'Must', verified: true },
        { id: 'CP-R02', text: 'Extract policy number, loss date, amount and parties with confidence scores', priority: 'Must', verified: true },
        { id: 'CP-R03', text: 'Route low-confidence extractions to human review', priority: 'Must', verified: true },
        { id: 'CP-R04', text: 'Match claimants to existing policyholders', priority: 'Must', verified: true },
        { id: 'CP-R05', text: 'Weekly claims volume report for operations leads', priority: 'Should', verified: true },
      ],
    },
    deployment: { url: 'claimpilot.buildsetgrow.app', host: 'Fly.io', region: 'ord', deploymentId: 'rel_4f1c9a', deployedAt: '2025-04-22T06:40:00Z', status: 'Live' },
    repo: { slug: 'buildsetgrow/claimpilot', branch: 'main', tag: 'v1.0.0', commit: '3b8d61f0e2c4', mergedPrs: 57 },
    release: { version: 'v1.0.0', approvedBy: 'Dana Whitfield', notes: ['Multi-format claim ingestion', 'Field extraction with confidence routing', 'Claimant matching'] },
    qualification: {
      reportId: 'QR-0467',
      suites: [
        { name: 'Functional acceptance', passed: 48, total: 48 },
        { name: 'Extraction accuracy evals', passed: 291, total: 300 },
        { name: 'Accessibility (WCAG 2.2 AA)', passed: 26, total: 27 },
        { name: 'Security baseline', passed: 24, total: 24 },
      ],
      waivers: ['9 extraction evals on handwritten forms below threshold; routed to human review by design', '1 colour-contrast issue in a legacy PDF viewer; fixed in v1.0.1'],
    },
    spend: [
      { label: 'Model inference', usd: 289.4 },
      { label: 'Agent compute', usd: 98.7 },
      { label: 'CI and preview environments', usd: 51.2 },
      { label: 'Evaluation runs', usd: 58.3 },
    ],
    phases: [
      { phase: 'intake', hours: 1.8 },
      { phase: 'architecture', hours: 5.0 },
      { phase: 'engineering', hours: 25.6 },
      { phase: 'integration', hours: 6.3 },
      { phase: 'qualification', hours: 6.1 },
      { phase: 'release', hours: 1.2 },
    ],
    consumed: [
      { packageId: 'db-persistence', name: 'Supabase Persistence Kit', version: '1.4.0', use: 'As-is' },
      { packageId: 'workflow', name: 'Durable Workflow Runner', version: '1.2.0', use: 'Extended' },
      { packageId: 'audit-log', name: 'Audit Log', version: '1.0.2', use: 'As-is' },
      { packageId: 'ai-spend', name: 'AI Expenditure Guard', version: '1.0.0', use: 'Configured' },
      { packageId: 'entity-res', name: 'Entity Resolution', version: '1.0.0', use: 'Configured' },
      { packageId: 'reporting', name: 'Report Builder', version: '0.9.0', use: 'As-is' },
    ],
    produced: [
      { packageId: 'doc-ingest', name: 'Document Ingestion Pipeline', version: '1.0.0', state: 'qualified', summary: 'PDF, image and email attachments into normalised documents' },
      { packageId: 'extract', name: 'Schema-Bound Extraction', version: '1.0.0', state: 'qualified', summary: 'Typed field extraction with per-field confidence' },
      { packageId: 'evals', name: 'Eval & Regression Harness', version: '2.0.0', state: 'qualified', summary: 'Promoted from project-local evals to a shared harness' },
    ],
    decisions: [
      { date: '2025-04-20T08:15:00Z', title: 'PRD approved', decision: 'Approved PRD v1.4 and prototype as build baseline', by: 'Dana Whitfield' },
      { date: '2025-04-21T10:30:00Z', title: 'Budget cap raised', decision: 'Raised cap from $480 to $520 for extra extraction eval runs', by: 'Dana Whitfield' },
      { date: '2025-04-21T22:15:00Z', title: 'Handwriting waiver', decision: 'Handwritten forms always route to human review', by: 'Marcus Lee' },
      { date: '2025-04-22T06:30:00Z', title: 'Release approved', decision: 'Promoted v1.0.0 to production', by: 'Dana Whitfield' },
    ],
  },
  {
    id: 'ledgerloop',
    name: 'LedgerLoop',
    domain: 'Finance reconciliation',
    summary: 'Matches bank transactions to invoices and flags exceptions for month-end close.',
    startedAt: '2025-04-02T07:00:00Z',
    closedAt: '2025-04-04T11:00:00Z',
    durationHours: 52.0,
    budgetUsd: 520,
    spentUsd: 468.3,
    prd: {
      version: 'PRD v1.0',
      approvedBy: 'Marcus Lee',
      approvedAt: '2025-04-02T06:30:00Z',
      prototype: 'Magic Patterns prototype · 7 screens',
      requirements: [
        { id: 'LL-R01', text: 'Import bank feeds and invoice exports daily', priority: 'Must', verified: true },
        { id: 'LL-R02', text: 'Auto-match transactions to invoices with explainable rules', priority: 'Must', verified: true },
        { id: 'LL-R03', text: 'Resolve the same vendor across name variants', priority: 'Must', verified: true },
        { id: 'LL-R04', text: 'Exception queue for unmatched items', priority: 'Must', verified: true },
        { id: 'LL-R05', text: 'Month-end close report export', priority: 'Should', verified: true },
      ],
    },
    deployment: { url: 'ledgerloop.buildsetgrow.app', host: 'Vercel', region: 'iad1', deploymentId: 'dpl_Lq0x8Rt2c', deployedAt: '2025-04-04T10:45:00Z', status: 'Live' },
    repo: { slug: 'buildsetgrow/ledgerloop', branch: 'main', tag: 'v1.2.0', commit: 'c5a7e3092db1', mergedPrs: 63 },
    release: { version: 'v1.2.0', approvedBy: 'Marcus Lee', notes: ['Daily bank and invoice import', 'Rule-based matching with vendor resolution', 'Exception queue and close report'] },
    qualification: {
      reportId: 'QR-0402',
      suites: [
        { name: 'Functional acceptance', passed: 41, total: 41 },
        { name: 'Matching accuracy regression', passed: 498, total: 500 },
        { name: 'Accessibility (WCAG 2.2 AA)', passed: 24, total: 24 },
        { name: 'Security baseline', passed: 20, total: 20 },
      ],
      waivers: ['2 split-payment cases go to the exception queue by design'],
    },
    spend: [
      { label: 'Model inference', usd: 241.5 },
      { label: 'Agent compute', usd: 112.4 },
      { label: 'CI and preview environments', usd: 66.0 },
      { label: 'Evaluation runs', usd: 48.4 },
    ],
    phases: [
      { phase: 'intake', hours: 2.0 },
      { phase: 'architecture', hours: 6.4 },
      { phase: 'engineering', hours: 29.8 },
      { phase: 'integration', hours: 6.9 },
      { phase: 'qualification', hours: 5.6 },
      { phase: 'release', hours: 1.3 },
    ],
    consumed: [
      { packageId: 'auth-legacy', name: 'Clerk Auth Adapter', version: '1.1.0', use: 'As-is' },
      { packageId: 'db-persistence', name: 'Supabase Persistence Kit', version: '1.2.0', use: 'As-is' },
      { packageId: 'workflow', name: 'Durable Workflow Runner', version: '1.1.0', use: 'Configured' },
      { packageId: 'audit-log', name: 'Audit Log', version: '1.0.0', use: 'As-is' },
    ],
    produced: [
      { packageId: 'entity-res', name: 'Entity Resolution', version: '1.0.0', state: 'qualified', summary: 'Fuzzy matching of organisations and people across sources' },
      { packageId: 'ai-spend', name: 'AI Expenditure Guard', version: '1.0.0', state: 'qualified', summary: 'Per-run model spend caps with automatic stop' },
      { packageId: 'reporting', name: 'Report Builder', version: '0.9.0', state: 'candidate', summary: 'Tabular report export; awaiting a second consumer to qualify' },
    ],
    decisions: [
      { date: '2025-04-02T06:30:00Z', title: 'PRD approved', decision: 'Approved PRD v1.0 and prototype as build baseline', by: 'Marcus Lee' },
      { date: '2025-04-03T09:00:00Z', title: 'Spend controls', decision: 'Add per-run model spend cap after a runaway retry loop', by: 'Marcus Lee' },
      { date: '2025-04-04T10:30:00Z', title: 'Release approved', decision: 'Promoted v1.2.0 to production', by: 'Marcus Lee' },
    ],
  },
  {
    id: 'shiftwise',
    name: 'ShiftWise',
    domain: 'Workforce scheduling',
    summary: 'Shift scheduling and swap requests for multi-site hourly teams.',
    startedAt: '2025-03-18T08:00:00Z',
    closedAt: '2025-03-21T00:00:00Z',
    durationHours: 64.0,
    budgetUsd: 600,
    spentUsd: 571.2,
    prd: {
      version: 'PRD v1.2',
      approvedBy: 'Dana Whitfield',
      approvedAt: '2025-03-18T07:30:00Z',
      prototype: 'Magic Patterns prototype · 11 screens',
      requirements: [
        { id: 'SW-R01', text: 'Managers publish weekly schedules per site', priority: 'Must', verified: true },
        { id: 'SW-R02', text: 'Staff request and accept shift swaps', priority: 'Must', verified: true },
        { id: 'SW-R03', text: 'Enforce max-hours and rest-period rules', priority: 'Must', verified: true },
        { id: 'SW-R04', text: 'Full audit trail of schedule changes', priority: 'Must', verified: true },
        { id: 'SW-R05', text: 'Payroll export', priority: 'Should', verified: true },
      ],
    },
    deployment: { url: 'shiftwise.buildsetgrow.app', host: 'Vercel', region: 'iad1', deploymentId: 'dpl_Sw4kD91zP', deployedAt: '2025-03-20T23:40:00Z', status: 'Live' },
    repo: { slug: 'buildsetgrow/shiftwise', branch: 'main', tag: 'v1.0.0', commit: '0f6a2c8d54e9', mergedPrs: 71 },
    release: { version: 'v1.0.0', approvedBy: 'Dana Whitfield', notes: ['Weekly schedule publishing', 'Shift swaps with rule enforcement', 'Payroll export'] },
    qualification: {
      reportId: 'QR-0318',
      suites: [
        { name: 'Functional acceptance', passed: 44, total: 44 },
        { name: 'Scheduling rules regression', passed: 150, total: 150 },
        { name: 'Accessibility (WCAG 2.2 AA)', passed: 25, total: 26 },
        { name: 'Security baseline', passed: 18, total: 18 },
      ],
      waivers: ['1 focus-order issue in the swap dialog; fixed in v1.0.1'],
    },
    spend: [
      { label: 'Model inference', usd: 276.8 },
      { label: 'Agent compute', usd: 151.0 },
      { label: 'CI and preview environments', usd: 88.6 },
      { label: 'Evaluation runs', usd: 54.8 },
    ],
    phases: [
      { phase: 'intake', hours: 2.4 },
      { phase: 'architecture', hours: 8.1 },
      { phase: 'engineering', hours: 37.5 },
      { phase: 'integration', hours: 8.2 },
      { phase: 'qualification', hours: 6.4 },
      { phase: 'release', hours: 1.4 },
    ],
    consumed: [],
    produced: [
      { packageId: 'db-persistence', name: 'Supabase Persistence Kit', version: '1.0.0', state: 'qualified', summary: 'Typed schema, migrations and generated client' },
      { packageId: 'workflow', name: 'Durable Workflow Runner', version: '1.0.0', state: 'qualified', summary: 'Retryable, resumable background workflows' },
      { packageId: 'audit-log', name: 'Audit Log', version: '1.0.0', state: 'qualified', summary: 'Append-only change history for any table' },
      { packageId: 'auth-legacy', name: 'Clerk Auth Adapter', version: '1.0.0', state: 'deprecated', summary: 'Superseded by Supabase Auth + Role Policies' },
    ],
    decisions: [
      { date: '2025-03-18T07:30:00Z', title: 'PRD approved', decision: 'Approved PRD v1.2 and prototype as build baseline', by: 'Dana Whitfield' },
      { date: '2025-03-18T15:00:00Z', title: 'Foundation packaging', decision: 'Build persistence, workflow and audit as standalone packages', by: 'Dana Whitfield' },
      { date: '2025-03-20T23:30:00Z', title: 'Release approved', decision: 'Promoted v1.0.0 to production', by: 'Dana Whitfield' },
    ],
  },
]

export const getClosedProject = (id: string | undefined | null) => CLOSED_PROJECTS.find((p) => p.id === id)

/* ------------------------------------------------------------------ */
/*  Bounded change requests: reopening a closed project.  Simulated.  */
/* ------------------------------------------------------------------ */

export type ChangeRequest = {
  id: string
  projectId: string
  scope: string
  budgetCapUsd: number
  timeCapHours: number
  requirementIds: string[]
  packageIds: string[]
  createdAt: string
}

export const changeRequestStore = createStore<{ requests: ChangeRequest[]; nextNumber: number }>({
  requests: [],
  nextNumber: 31,
})

export const useChangeRequests = () => useStore(changeRequestStore, (s) => s.requests)

export function submitChangeRequest(cr: Omit<ChangeRequest, 'id' | 'createdAt'>): ChangeRequest {
  const n = changeRequestStore.get().nextNumber
  const created: ChangeRequest = { ...cr, id: `CR-${String(n).padStart(3, '0')}`, createdAt: new Date().toISOString() }
  changeRequestStore.set((s) => ({ requests: [...s.requests, created], nextNumber: s.nextNumber + 1 }))
  return created
}
