import React from 'react'

import Home from '../68tJ3eibMp2PzUkKstSa7g.frame'
import { ProcessPage } from '../68tJ3eibMp2PzUkKstSa7g.frame/components/ProcessPage'
import { BusinessNeedsPage } from '../68tJ3eibMp2PzUkKstSa7g.frame/components/BusinessNeedsPage'
import { AssessmentPage } from '../68tJ3eibMp2PzUkKstSa7g.frame/components/AssessmentPage'
import { PrivacyPage } from '../68tJ3eibMp2PzUkKstSa7g.frame/components/PrivacyPage'

import { bindAssessment } from '../68tJ3eibMp2PzUkKstSa7g.frame/components/assessmentTransport.mjs'

const binding = bindAssessment({
  VITE_ASSESSMENT_TRANSPORT: import.meta.env.VITE_ASSESSMENT_TRANSPORT,
  VITE_ASSESSMENT_ENDPOINT: import.meta.env.VITE_ASSESSMENT_ENDPOINT,
  VITE_ASSESSMENT_DISABLED: import.meta.env.VITE_ASSESSMENT_DISABLED,
}, window)

/** The size every frame draws at, unless one exports its own. */
export const viewport = 'web'

export default function Prototype() {
  const path = typeof window === 'undefined' ? '/' : window.location.pathname.replace(/\/$/, '') || '/'
  if (path === '/how-we-work') return <ProcessPage />
  if (path === '/your-business-needs') return <BusinessNeedsPage />
  if (path === '/assessment' || path === '/assessment/index.html') return <AssessmentPage {...binding} />
  if (path === '/privacy') return <PrivacyPage />
  return <Home />
}
