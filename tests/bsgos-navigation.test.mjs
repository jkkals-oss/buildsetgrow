import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
import React from 'react'
import { renderToString } from 'react-dom/server'

test('authenticated prototype screens render with three primary tabs and simulation disclaimer', async () => {
  const vite = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom' })
  try {
    const { OperatorContext } = await vite.ssrLoadModule('/src/bsgos/OperatorContext.tsx')
    const router = await vite.ssrLoadModule('/src/bsgos/shared/bsg/router.ts')
    const cases = [
      ['portfolio', 'portfolio'], ['closed', 'closed'],
      ['closed', 'closed-project', 'barrelhopper'], ['capabilities', 'capabilities'],
      ['capability', 'capability', undefined, 'auth-rbac'], ['new-project', 'new-project'],
      ['project', 'project', 'synq'], ['settings', 'settings'], ['standards', 'models'],
      ['agents', 'agents'], ['integrations', 'integrations'], ['cost', 'cost'], ['approvals', 'approvals'],
      ['standards', 'standards'], ['assignment', 'assignment', 'synq'], ['qualification', 'qualification', 'synq'],
      ['manager','manager','synq'], ['release','release','synq'],
    ]
    for (const [file, name, projectId, capabilityId] of cases) {
      const route = { name, projectId, capabilityId }
      router.routeStore.set({ route, history: [] })
      const { default: Screen } = await vite.ssrLoadModule('/src/bsgos/' + file + '/index.tsx')
      const html = renderToString(React.createElement(OperatorContext.Provider, {
        value: { email: 'jasleen@buildsetgrow.com', signOut: async () => {} },
      }, React.createElement(Screen, { route })))
      assert.ok(html.includes('aria-label="Primary"'), name)
      assert.ok(html.includes('Reusable Packages'), name)
      assert.ok(html.includes('Simulated data'), name)
      assert.ok(!html.includes('Simulated authentication'), name)
    }
    assert.deepEqual(router.PRIMARY_TABS.map(t => t.label), ['Active','Closed','Reusable Packages'])
    assert.equal(router.tabFor({ name:'closed-project' }), 'closed')
    assert.equal(router.tabFor({ name:'capability' }), 'packages')
    assert.equal(router.tabFor({ name:'models' }), null)
  } finally { await vite.close() }
})
