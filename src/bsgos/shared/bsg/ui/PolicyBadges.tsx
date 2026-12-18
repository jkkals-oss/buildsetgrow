import React from 'react'
import { Lock } from 'lucide-react'

import { MANDATORY_LABEL, MODE_META, SEVERITY_META, type MandatoryClass, type PolicyMode, type PolicySeverity } from '../data/policies'
import { StatusBadge, StatusDot } from './Status'

/** Enforcement mode of a policy: Hard Block, Approval Required, Warning, Monitoring. */
export function ModeBadge({ mode }: { mode: PolicyMode }) {
  return <StatusBadge tone={MODE_META[mode].tone} label={MODE_META[mode].label} />
}

export function SeverityLabel({ severity }: { severity: PolicySeverity }) {
  return (
    <span className="inline-flex items-center gap-1.5 whitespace-nowrap text-xs text-ink-2">
      <StatusDot tone={SEVERITY_META[severity].tone} />
      {SEVERITY_META[severity].label}
    </span>
  )
}

/** Marks a policy overlays cannot weaken. */
export function MandatoryLock({ cls, withLabel = true }: { cls: MandatoryClass; withLabel?: boolean }) {
  return (
    <span
      title={`Mandatory ${MANDATORY_LABEL[cls].toLowerCase()} policy — project overlays may tighten but never weaken it`}
      className="inline-flex items-center gap-1 whitespace-nowrap text-2xs font-medium text-ink-2"
    >
      <Lock size={11} className="text-ink-3" />
      {withLabel && MANDATORY_LABEL[cls]}
    </span>
  )
}
