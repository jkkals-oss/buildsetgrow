import React, { useCallback, useEffect, useState } from 'react'

import { Header } from './components/Header'
import { Hero } from './components/Hero'
import { Problem } from './components/Problem'
import { WhatWeDo } from './components/WhatWeDo'
import { Services } from './components/Services'
import { PrototypeShowcase } from './components/PrototypeShowcase'
import { WhyUs } from './components/WhyUs'
import { Founder } from './components/Founder'
import { FAQ } from './components/FAQ'
import { Contact } from './components/Contact'
import { Footer } from './components/Footer'
import { Button, Eyebrow, Headline } from './components/ui'
import { ArrowRight } from 'lucide-react'
import { PencilDefs } from './components/leaves/Leaf'
import { MotionProvider } from './components/motion'
import type { ServiceInterest } from './components/content'

type Props = Partial<typeof args>

export default function Home(props: Props) {
  const { service: initialService, formState, leafMotion } = { ...args, ...props }
  const [service, setService] = useState<ServiceInterest>(initialService as ServiceInterest)

  useEffect(() => setService(initialService as ServiceInterest), [initialService])

  useEffect(() => {
    document.title = 'BuildSetGrow | Business Solutions for Growing Companies'
    setMeta(
      'description',
      'BuildSetGrow helps growing businesses align strategy, improve processes, and build technology around their needs.'
    )
    setMeta('og:title', 'BuildSetGrow | Business Solutions for Growing Companies', 'property')
    setMeta('og:url', 'https://buildsetgrow.com', 'property')
  }, [])

  const chooseService = useCallback((s: ServiceInterest) => {
    setService(s)
    document.getElementById('contact')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }, [])

  return (
    <MotionProvider leafMotion={leafMotion}>
      <div className="relative min-w-0 overflow-x-clip bg-ink font-sans text-ivory selection:bg-ember/30">
        <PencilDefs />
        <a
          href="#main"
          className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-ivory focus:px-4 focus:py-2 focus:text-graphite"
        >
          Skip to content
        </a>
        <Header />
        <main id="main">
          <Hero />
          <section id="growth-assessment" aria-labelledby="growth-assessment-title" className="border-y border-ivory/10 bg-ink-2">
            <div className="mx-auto grid min-w-0 max-w-[1240px] gap-10 px-5 sm:px-8 lg:grid-cols-12 lg:items-center lg:gap-12" style={{ paddingBlock: 'clamp(64px, 7vw, 112px)' }}>
              <div className="min-w-0 lg:col-span-7">
                <Eyebrow>Free business growth assessment</Eyebrow>
                <Headline className="mt-6 break-words text-[36px] sm:text-[44px] lg:text-[48px]">
                  <span id="growth-assessment-title">Build a stronger business. <em className="block text-terracotta">Find your next growth opportunity.</em></span>
                </Headline>
                <p className="mt-5 max-w-xl text-[15.5px] leading-relaxed text-stone">
                  Discover where to reduce operating costs, build capacity and unlock new revenue through better systems, products and customer experiences.
                </p>
                <div className="mt-8 flex flex-wrap items-center" style={{ columnGap: 24, rowGap: 12 }}>
                  <Button href="/assessment/" className="!whitespace-normal text-center">Take the Free Assessment <ArrowRight size={16} aria-hidden /></Button>
                  <span className="text-[13px] text-stone">No email required</span>
                </div>
              </div>
              <div className="min-w-0 rounded-2xl border border-ivory/12 bg-ink p-6 sm:p-8 lg:col-span-5">
                <p className="text-xs font-semibold uppercase tracking-wider text-terracotta">What you'll discover</p>
                <ul className="mt-4 divide-y divide-ivory/10 text-[15px] leading-relaxed text-ivory">
                  {['Reduce costs — estimate the time and cost of repetitive operational work', 'Grow revenue — uncover opportunities for new products, services and customer experiences', 'Build capacity — identify systems and processes that could limit your growth'].map((item, i) => (
                    <li key={item} className="flex gap-4 py-4"><span aria-hidden className="shrink-0 text-terracotta">0{i + 1}</span><span className="min-w-0 break-words">{item}</span></li>
                  ))}
                </ul>
                <p className="mt-2 text-xs leading-relaxed text-stone">Personalized recommendations based on your answers.</p>
              </div>
            </div>
          </section>
          <Problem />
          <WhatWeDo />
          <PrototypeShowcase />
          <Services onChoose={chooseService} />
          <WhyUs />
          <Founder />
          <FAQ />
          <Contact
            service={service}
            onServiceChange={setService}
            previewState={formState as 'default' | 'errors' | 'submitted'}
          />
        </main>
        <Footer />
      </div>
    </MotionProvider>
  )
}

export const args = {
  service: 'Not sure',
  formState: 'default',
  leafMotion: true,
}

export const argTypes = {
  service: { control: 'radio', options: ['Build', 'Set', 'Grow', 'Not sure'] },
  formState: { control: 'select', options: ['default', 'errors', 'submitted'] },
  leafMotion: { control: 'boolean' },
}

function setMeta(name: string, content: string, attr: 'name' | 'property' = 'name') {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${name}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, name)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
}
