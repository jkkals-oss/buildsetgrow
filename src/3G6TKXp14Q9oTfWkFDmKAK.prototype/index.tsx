import React from 'react'

import Home from '../68tJ3eibMp2PzUkKstSa7g.frame'
import { ProcessPage } from '../68tJ3eibMp2PzUkKstSa7g.frame/components/ProcessPage'
import { BusinessNeedsPage } from '../68tJ3eibMp2PzUkKstSa7g.frame/components/BusinessNeedsPage'
import { AssessmentPage } from '../68tJ3eibMp2PzUkKstSa7g.frame/components/AssessmentPage'
import { PrivacyPage } from '../68tJ3eibMp2PzUkKstSa7g.frame/components/PrivacyPage'

import { createTransport } from '../68tJ3eibMp2PzUkKstSa7g.frame/components/assessmentLifecycle.mjs'

// Only an explicit loopback test build may bind the fixture endpoint.
const transport = import.meta.env.VITE_ASSESSMENT_TRANSPORT === 'fixture' &&
  ['127.0.0.1', 'localhost', '[::1]'].includes(window.location.hostname)
  ? createTransport('/__fixtures/assessment', window.fetch.bind(window))
  : undefined

/** The size every frame draws at, unless one exports its own. */
export const viewport = 'web'

export default function Prototype() {
  const path = typeof window === 'undefined' ? '/' : window.location.pathname.replace(/\/$/, '') || '/'
  if (path === '/how-we-work') return <ProcessPage />
  if (path === '/your-business-needs') return <BusinessNeedsPage />
  if (path === '/assessment' || path === '/assessment/index.html') return <AssessmentPage transport={transport} />
  if (path === '/privacy') return <PrivacyPage />
  return <Home />
}
