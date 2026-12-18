import React, { useState } from 'react'
import { Cpu } from 'lucide-react'

import { SectionHeading } from '../../shared/bsg/ui/PageHeader'
import { Table } from '../../shared/bsg/ui/Table'
import { Drawer } from '../../shared/bsg/ui/Drawer'
import { SimulatedTag } from '../../shared/bsg/ui/Status'
import { usd } from '../../shared/bsg/format'
import { navigate } from '../../shared/bsg/router'
import { DETERMINISTIC_OPS, MODELS, saveRoute, useRoutes, type Intensity, type ModelRoute } from '../../shared/bsg/data/standards'

const INTENSITY: Intensity[] = ['none', 'low', 'medium', 'high']

export function RoutingTab() {
  const routes = useRoutes()
  const [open, setOpen] = useState<string | null>(null)
  const current = routes.find((r) => r.id === open) ?? null
  const blended = routes.reduce((n, r) => n + r.avgCost * r.share, 0)

  return (
    <div className="space-y-8">
      <section>
        <SectionHeading
          title="Routing by task category"
          meta={<span className="inline-flex items-center gap-1.5">Blended {usd(blended)} per accepted assignment <SimulatedTag /></span>}
        />
        <p className="mb-3 max-w-3xl text-xs text-ink-2">
          The dispatcher applies this table when it starts an assignment (policies{' '}
          <button type="button" className="font-mono underline-offset-2 hover:underline" onClick={() => navigate({ name: 'standards', tab: 'policy:MRT-001' })}>MRT-001</button>–
          <button type="button" className="font-mono underline-offset-2 hover:underline" onClick={() => navigate({ name: 'standards', tab: 'policy:MRT-003' })}>MRT-003</button>
          ). Routine work goes to economical models; architecture, security, state and hard reasoning go to stronger ones. The fallback is used once, after the preferred model fails validation.
        </p>
        <Table
          rows={routes}
          rowKey={(r) => r.id}
          selectedKey={open}
          onRowClick={(r) => setOpen(r.id)}
          columns={[
            {
              key: 'c',
              header: 'Task category',
              render: (r) => (
                <div className="min-w-[200px]">
                  <div className="font-medium">{r.category}</div>
                  <div className="text-xs text-ink-3">{r.examples}</div>
                </div>
              ),
            },
            { key: 'p', header: 'Preferred', render: (r) => <span className="whitespace-nowrap font-mono text-xs">{r.preferred}</span> },
            { key: 'f', header: 'Fallback', className: 'hidden md:table-cell', render: (r) => <span className="whitespace-nowrap font-mono text-xs text-ink-2">{r.fallback}</span> },
            { key: 'i', header: 'Reasoning', render: (r) => <IntensityMeter v={r.intensity} /> },
            { key: 'x', header: 'Max context', align: 'right', className: 'hidden sm:table-cell', render: (r) => <span className="tabular-nums">{r.maxContextK}K</span> },
            { key: 'r', header: 'Retries', align: 'right', className: 'hidden sm:table-cell', render: (r) => <span className="tabular-nums">{r.retries}</span> },
            { key: 's', header: 'Share', align: 'right', className: 'hidden lg:table-cell', render: (r) => <span className="tabular-nums text-ink-2">{Math.round(r.share * 100)}%</span> },
            { key: 'a', header: 'Avg / accepted', align: 'right', render: (r) => <span className="tabular-nums">{usd(r.avgCost)}</span> },
          ]}
        />
      </section>

      <section>
        <SectionHeading title="Runs as software, not a model" meta="Deterministic operations never consume model calls" />
        <div className="overflow-hidden rounded-lg border border-line bg-surface">
          {DETERMINISTIC_OPS.map((o) => (
            <div key={o.op} className="flex flex-wrap items-center gap-x-4 gap-y-1 border-b border-line px-3 py-2.5 last:border-b-0">
              <Cpu size={14} className="shrink-0 text-ink-3" />
              <span className="min-w-0 flex-1 font-medium">{o.op}</span>
              <span className="font-mono text-xs text-ink-2">{o.runs}</span>
              <span className="w-44 text-right text-xs tabular-nums text-ink-2">{o.saved.toLocaleString()} model calls avoided</span>
            </div>
          ))}
        </div>
        <p className="mt-2 flex items-center gap-1.5 text-2xs text-ink-3"><SimulatedTag /> Calls avoided this month across all projects.</p>
      </section>

      <RouteDrawer route={current} onClose={() => setOpen(null)} />
    </div>
  )
}

function IntensityMeter({ v }: { v: Intensity }) {
  const lvl = INTENSITY.indexOf(v)
  return (
    <span className="inline-flex items-center gap-2 whitespace-nowrap text-xs text-ink-2">
      <span className="flex gap-0.5">
        {[1, 2, 3].map((i) => (
          <span key={i} className={`h-2.5 w-1 rounded-sm ${i <= lvl ? 'bg-ink-2' : 'bg-line'}`} />
        ))}
      </span>
      <span className="capitalize">{v}</span>
    </span>
  )
}

function Select({ label, value, options, onChange }: { label: string; value: string; options: Record<string, string>; onChange: (v: string) => void }) {
  return (
    <label className="flex items-center justify-between gap-4">
      <span className="text-xs text-ink-2">{label}</span>
      <select value={value} onChange={(e) => onChange(e.target.value)} className="h-8 w-56 rounded-md border border-line bg-surface px-2 text-[13px] outline-none focus:border-line-strong">
        {Object.entries(options).map(([k, l]) => (
          <option key={k} value={k}>{l}</option>
        ))}
      </select>
    </label>
  )
}

function RouteDrawer({ route, onClose }: { route: ModelRoute | null; onClose: () => void }) {
  const opt = (xs: readonly string[]) => Object.fromEntries(xs.map((x) => [x, x]))
  return (
    <Drawer open={!!route} onClose={onClose} title={route?.category ?? ''} subtitle="Changes apply to assignments routed after saving.">
      {route && (
        <div className="space-y-3">
          <p className="pb-2 text-ink-2">{route.examples}</p>
          <Select label="Preferred model" value={route.preferred} options={opt(MODELS)} onChange={(v) => saveRoute(route.id, { preferred: v })} />
          <Select label="Fallback model" value={route.fallback} options={opt(MODELS)} onChange={(v) => saveRoute(route.id, { fallback: v })} />
          <Select
            label="Reasoning intensity"
            value={route.intensity}
            options={{ none: 'None', low: 'Low', medium: 'Medium', high: 'High' }}
            onChange={(v) => saveRoute(route.id, { intensity: v as Intensity })}
          />
          <Select
            label="Maximum context"
            value={String(route.maxContextK)}
            options={{ '16': '16K tokens', '24': '24K tokens', '32': '32K tokens', '48': '48K tokens', '64': '64K tokens', '96': '96K tokens', '128': '128K tokens' }}
            onChange={(v) => saveRoute(route.id, { maxContextK: Number(v) })}
          />
          <Select
            label="Retry policy"
            value={String(route.retries)}
            options={{ '0': 'No retry — escalate', '1': '1 retry, then escalate', '2': '2 retries, then escalate', '3': '3 retries (CBR-001 maximum)' }}
            onChange={(v) => saveRoute(route.id, { retries: Number(v) })}
          />
          {(route.id === 'arch' || route.id === 'sec') && !['o3', 'o4-mini'].includes(route.preferred) && (
            <p className="rounded-md bg-warn-soft px-3 py-2 text-xs text-ink">
              Architecture and security work is normally routed to a reasoning model. An economical model here raises correction rates.
            </p>
          )}
        </div>
      )}
    </Drawer>
  )
}
