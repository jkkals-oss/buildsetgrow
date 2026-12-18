import type { Route } from '../router'

/** Live build figures per project (simulated). Projects without an entry fall back to NEW_BUILD. */
export type BuildStats = {
  progress: number
  activeAgents: number
  outstandingDeps: number
  /** One line on what the build is doing right now. */
  now: string
}

export const BUILD_STATS: Record<string, BuildStats> = {
  synq: { progress: 0.58, activeAgents: 6, outstandingDeps: 3, now: '11 of 19 assignments accepted · INT-02 activated 12 min ago' },
  thepmnow: { progress: 0.86, activeAgents: 1, outstandingDeps: 1, now: 'Release blocked by AI-quality suite' },
  adaptihire: { progress: 0.08, activeAgents: 1, outstandingDeps: 4, now: 'Waiting on architecture approval' },
  barrelhopper: { progress: 1, activeAgents: 0, outstandingDeps: 0, now: 'v1.0.1 in production · patch 1.0.2 qualified' },
}

export const NEW_BUILD: BuildStats = { progress: 0.02, activeAgents: 2, outstandingDeps: 6, now: 'Architecture in progress' }

/** Exceptions that need the operator — the top of the portfolio. Routine activity is deliberately absent. */
export type Attention = {
  id: string
  projectId: string
  tone: 'warn' | 'err'
  title: string
  detail: string
  action: { label: string; to: Route }
  /** Approval that resolves it; the item disappears once that approval is decided. */
  approvalId?: string
}

export const ATTENTION: Attention[] = [
  {
    id: 'att-1',
    projectId: 'thepmnow',
    tone: 'err',
    title: 'Release blocked: 2 AI-quality assertions failed',
    detail: 'Digest summaries contain unsupported claims at 4.1% against a 3.0% threshold. A bounded correction is recommended.',
    action: { label: 'Decide', to: { name: 'approvals', projectId: 'thepmnow' } },
    approvalId: 'APR-2041',
  },
  {
    id: 'att-2',
    projectId: 'thepmnow',
    tone: 'warn',
    title: 'Will reach its $380 hard stop before release',
    detail: '$341.75 spent; $71 of work remains. Budget increase of $50 requested.',
    action: { label: 'Review budget', to: { name: 'approvals', projectId: 'thepmnow' } },
    approvalId: 'APR-2040',
  },
  {
    id: 'att-3',
    projectId: 'adaptihire',
    tone: 'warn',
    title: '4 workstreams queued behind an architecture decision',
    detail: 'pgvector in Supabase with the approved Semantic Search capability is recommended.',
    action: { label: 'Decide', to: { name: 'approvals', projectId: 'adaptihire' } },
    approvalId: 'APR-2039',
  },
  {
    id: 'att-4',
    projectId: 'synq',
    tone: 'warn',
    title: 'Integration blocked: Amadeus sandbox credentials expired',
    detail: 'INT-03 cannot run fare-sync tests. Rotate the key in Integrations; nothing else is affected.',
    action: { label: 'Open project', to: { name: 'project', projectId: 'synq', tab: 'engineering' } },
  },
]
