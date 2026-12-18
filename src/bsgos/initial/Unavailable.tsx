import React from 'react'
import { AppShell } from '../shared/bsg/ui/AppShell'
import { Button, PageHeader } from '../shared/bsg/ui'
import { navigate, type Route } from '../shared/bsg/router'

export default function Unavailable({ route }: {route?:Route}) {
  const pkg = route?.name === 'capability'
  return <AppShell>
    <PageHeader title={pkg ? 'Package details' : 'Project workspace'} description="No record has been registered for this view." />
    <div className="p-6"><section className="rounded-lg border border-line bg-surface p-5">
      <p className="mb-3 text-ink-2">{pkg ? 'No reusable package exists.' : 'No project or engineering assignment exists.'} Operational persistence is not connected.</p>
      <Button onClick={() => navigate({name:pkg ? 'capabilities' : 'portfolio'})}>Back to {pkg ? 'Reusable Packages' : 'Active'}</Button>
    </section></div>
  </AppShell>
}
