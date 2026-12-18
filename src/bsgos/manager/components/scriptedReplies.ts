import type { Project } from '../../shared/bsg/data/projects'
import type { Assignment } from '../../shared/bsg/data/engineering'
import { usd } from '../../shared/bsg/format'
import { acceptAssignment, engStore, eligible, reassign, recordDecision, requestCorrection } from '../../shared/bsg/engineering'

export type Message = {
  id: string
  role: 'operator' | 'pm'
  text: string
  refs?: string[]
  /** Actions the Product Manager proposes; the operator authorizes one. */
  proposal?: { label: string; primary?: boolean; run: () => string }[]
  done?: string
}

/** Live assignments, so replies reflect actions taken since the page rendered. */
const live = (projectId: string) => engStore.get().assignments.filter((a) => a.projectId === projectId)
const find = (projectId: string, id: string) => live(projectId).find((a) => a.id === id)

export function seedFor(project: Project, list: Assignment[]): Message[] {
  const exceptions = list.filter((a) => a.action)
  const executing = list.filter((a) => a.status === 'executing')
  return [
    {
      id: 'seed-1',
      role: 'pm',
      text: `${project.name} brief, 11:30 UTC. ${list.filter((a) => a.status === 'accepted').length} of ${list.length} assignments accepted, ${executing.length} executing in parallel. Spend ${usd(project.spentUsd)} of ${usd(project.budgetUsd)}.\n${
        exceptions.length ? `${exceptions.length} item${exceptions.length > 1 ? 's need' : ' needs'} your authority; everything else is proceeding autonomously.` : 'Nothing needs your authority right now.'
      }`,
      refs: exceptions.map((a) => a.id),
    },
  ]
}

export function replyFor(input: string, project: Project, _list: Assignment[]): Message {
  const q = input.toLowerCase()
  const id = `pm${Date.now()}`
  const list = live(project.id)
  const pid = project.id

  if (/int-02|plaid|webhook/.test(q) && find(pid, 'int-02')) {
    const a = find(pid, 'int-02')!
    if (a.status !== 'failed') return { id, role: 'pm', text: `int-02 is ${a.status} now (attempt ${a.attempts} of ${a.maxAttempts}). I will report if it fails again.`, refs: ['int-02'] }
    return {
      id,
      role: 'pm',
      text:
        'int-02 failed twice with the same signature: Plaid sandbox signs the raw body, and the handler verifies parsed JSON. That is a known pattern, not a capability gap.\nRecommended: one bounded correction to verify.ts only, limit $5. Alternative: reassign to integrator-02 on gpt-4.1 (~$9). Deferring would also hold be-04 Card reconciliation.',
      refs: ['int-02', 'be-04'],
      proposal: [
        {
          label: 'Issue correction (≤ $5)',
          primary: true,
          run: () => {
            requestCorrection(pid, 'int-02', 'Verify webhook signature against raw body bytes; change verify.ts only.', 5)
            return 'Correction issued to integrator-01 — attempt 3 of 3, limit $5.'
          },
        },
        {
          label: 'Reassign to integrator-02',
          run: () => {
            reassign(pid, 'int-02', 'integrator-02', 'gpt-4.1')
            return 'Reassigned to integrator-02 on gpt-4.1 with a structured handoff.'
          },
        },
      ],
    }
  }

  if (/be-03|optimi[sz]er|accept/.test(q) && find(pid, 'be-03')) {
    const a = find(pid, 'be-03')!
    if (a.status !== 'review') return { id, role: 'pm', text: `be-03 is already ${a.status}. Its downstream work has been released where dependencies allow.`, refs: ['be-03'] }
    const unlocks = list.filter((x) => x.status === 'queued' && x.deps.includes('be-03') && x.deps.every((d) => d === 'be-03' || find(pid, d)?.status === 'accepted'))
    return {
      id,
      role: 'pm',
      text: `Yes. be-03 evidences all 6 acceptance criteria: 49 deterministic tests pass, contract itinerary-api v1.2 conforms, p95 612 ms against an 800 ms target. The independent architecture check found no boundary violations.\nAccepting releases ${unlocks.map((u) => u.id).join(' and ') || 'nothing yet'} immediately.`,
      refs: ['be-03', ...unlocks.map((u) => u.id)],
      proposal: [
        {
          label: 'Accept be-03',
          primary: true,
          run: () => {
            const r = acceptAssignment(pid, 'be-03', 'Accepted from the management conversation.')
            return r.length ? `Accepted. Released ${r.join(', ')}.` : 'Accepted.'
          },
        },
      ],
    }
  }

  if (/o3|model|routing|why.*ai-02/.test(q)) {
    return {
      id,
      role: 'pm',
      text:
        'ai-02 balances fare, rewards value and schedule fit — a multi-objective task. In a dry run gpt-4.1-mini missed the calibration target (0.71 vs 0.85 rank correlation), so routing policy MR-3 sent it to o3 (D-026).\nCost impact is +$4.20 over the economical route. Once weights are calibrated, the scoring itself runs as deterministic code with no model calls.',
      refs: ['ai-02'],
    }
  }

  if (/budget|spend|cost|expens/.test(q)) {
    const remaining = Math.max(0, project.budgetUsd * 0.78 - project.spentUsd)
    const forecast = project.spentUsd + remaining
    return {
      id,
      role: 'pm',
      text: `Actual spend is ${usd(project.spentUsd)}. Estimated remaining is ${usd(remaining)}, for a forecast of ${usd(forecast)} against ${usd(project.budgetUsd)} authorized (${Math.round((forecast / project.budgetUsd) * 100)}%).\nThe main risk is int-02: a third failure would add ~$9 and push be-04. Repeated-attempt spend so far is $4.81.`,
      refs: ['int-02'],
    }
  }

  if (/stand|status|summary|where|progress/.test(q)) {
    const ready = eligible(list)
    const ex = list.filter((a) => a.action)
    return {
      id,
      role: 'pm',
      text: `${list.filter((a) => a.status === 'accepted').length} of ${list.length} accepted; ${list.filter((a) => a.status === 'executing').length} executing; ${list.filter((a) => a.status === 'queued').length} queued behind dependencies.${
        ready.length ? ` ${ready.map((r) => r.id).join(', ')} ready to release.` : ''
      }\nCritical path: db-03 → sec-02 → qa-03. It waits on your database change approval; the ETA holds if that is approved within ~3 hours.${
        ex.length ? `\nNeeds you: ${ex.map((a) => a.id).join(', ')}.` : ''
      }`,
      refs: ex.map((a) => a.id),
    }
  }

  if (/faster|deadline|speed|accelerat/.test(q)) {
    return {
      id,
      role: 'pm',
      text: 'Concurrency is not the constraint — 4 agents are idle waiting on dependencies. The fastest gain is resolving db-03 now, which unblocks sec-02 and the security regression suite.',
      refs: ['db-03', 'sec-02', 'qa-03'],
    }
  }

  recordDecision({
    projectId: pid,
    title: `Operator instruction: ${input.length > 60 ? `${input.slice(0, 57)}…` : input}`,
    summary: 'Recorded in project state; applied at the next planning checkpoint and propagated to affected assignments.',
    by: 'Operator',
    authority: 'human',
    category: 'Instruction',
    refs: [],
  })
  return {
    id,
    role: 'pm',
    text: 'Recorded as an operator instruction in the project state and decision register. I will apply it at the next planning checkpoint and flag any assignment it changes before acting.',
  }
}
