import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import React from 'react'
import { renderToPipeableStream } from 'react-dom/server'
import { PassThrough } from 'node:stream'

function render(element) {
  return new Promise((resolve, reject) => {
    const stream = new PassThrough()
    let html = ''
    stream.on('data', chunk => { html += chunk })
    stream.on('end', () => resolve(html))
    stream.on('error', reject)
    const control = renderToPipeableStream(element, {
      onAllReady() { control.pipe(stream) },
      onError: reject,
    })
  })
}

test('clean live route graph renders with zero operational seed records', async () => {
  const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' })
  try {
    const { OperatorContext } = await vite.ssrLoadModule('/src/bsgos/OperatorContext.tsx')
    const router = await vite.ssrLoadModule('/src/bsgos/shared/bsg/router.ts')
    const { default: Workspace } = await vite.ssrLoadModule('/src/bsgos/Workspace.tsx')
    const cases = [
      ['portfolio','No projects are being built'], ['closed','No completed projects'],
      ['closed-project','No completed projects'], ['capabilities','No package matches'],
      ['capability','No reusable package exists'], ['new-project','Local draft only'],
      ['project','No project or engineering assignment exists'], ['settings','jasleen@buildsetgrow.com'],
      ['models','No model configured'], ['agents','Not activated'], ['integrations','Not configured'],
      ['cost','No receipts'], ['approvals','Nothing waiting for you here'],
      ['standards','Registered'], ['assignment','No project or engineering assignment exists'],
      ['qualification','No project or engineering assignment exists'],
      ['manager','No project or engineering assignment exists'], ['release','No project or engineering assignment exists'],
    ]
    for (const [name, expected] of cases) {
      router.routeStore.set({ route: { name, projectId:'synq', capabilityId:'auth-rbac' }, history: [] })
      const html = await render(React.createElement(OperatorContext.Provider, {
        value: { email: 'jasleen@buildsetgrow.com', signOut: async () => {} },
      }, React.createElement(Workspace)))
      assert.ok(html.includes('aria-label="Primary"'), name)
      assert.ok(html.includes('Reusable Packages'), name)
      assert.ok(html.includes('Execution not connected'), name)
      assert.ok(html.includes(expected), name + ': '+expected)
      assert.ok(!/Ledgerline|APR-204[01]|synq-git-main-bsg|Simulated data|Simulated records/.test(html), name)
      assert.ok(!html.includes('Simulated authentication'), name)
    }
    const { appStore } = await vite.ssrLoadModule('/src/bsgos/shared/bsg/store.ts')
    const { approvalsStore } = await vite.ssrLoadModule('/src/bsgos/shared/bsg/approvals.ts')
    const { engStore } = await vite.ssrLoadModule('/src/bsgos/shared/bsg/engineering.ts')
    const { CAPABILITIES } = await vite.ssrLoadModule('/src/bsgos/shared/bsg/data/capabilities.ts')
    const { CLOSED_PROJECTS } = await vite.ssrLoadModule('/src/bsgos/shared/bsg/data/closed.ts')
    for (const rows of [appStore.get().projects, approvalsStore.get().pending, approvalsStore.get().history,
      engStore.get().assignments, engStore.get().activity, engStore.get().decisions, CAPABILITIES, CLOSED_PROJECTS]) {
      assert.equal(rows.length, 0)
    }
    assert.deepEqual(router.PRIMARY_TABS.map(t => t.label), ['Active','Closed','Reusable Packages'])
  } finally { await vite.close() }
})

test('versioned master policy register is complete and does not claim enforcement', async () => {
  const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' })
  try {
    const { BEES, BLCP, RULES, POLICY_MANIFEST } = await vite.ssrLoadModule('/src/bsgos/governance/registry.ts')
    assert.deepEqual(BEES.map(r => r.id),Array.from({length:32},(_,i)=>'BEES-'+String(i+1).padStart(2,'0')))
    assert.deepEqual(BLCP.map(r => r.id),Array.from({length:18},(_,i)=>'CO-'+String(i+1).padStart(2,'0')))
    const clauses = RULES.flatMap(r => r.clauses)
    assert.equal(new Set(clauses.map(c=>c.id)).size, clauses.length)
    assert.equal(clauses.length,82)
    assert.ok(RULES.every(r=>r.enforcement==='not-connected'&&r.version==='1.0'&&r.clauses.every(c=>c.text.trim())))
    assert.match(POLICY_MANIFEST.sourceSha256,/^[a-f0-9]{64}$/)
    assert.match(POLICY_MANIFEST.authorityStatus,/Proposed/)
    assert.match(BLCP[7].clauses[0].text,/consumers authenticate producer/)
  } finally { await vite.close() }
})
