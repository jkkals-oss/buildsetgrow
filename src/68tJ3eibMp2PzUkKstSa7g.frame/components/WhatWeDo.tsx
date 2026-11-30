import React from 'react'

import { Eyebrow, Headline } from './ui'
import { Reveal } from './motion'
import { BeforeAfter } from './BeforeAfter'

export function WhatWeDo() {
  return (
    <section id="what-we-do" aria-labelledby="wwd-title" className="relative bg-ink">
      <div className="mx-auto max-w-[1240px] px-5 py-24 sm:px-8 lg:py-32">
        <div className="grid gap-14 lg:grid-cols-12 lg:gap-10">
          <Reveal className="lg:col-span-6">
            <Eyebrow>Solutions built around your business</Eyebrow>
            <Headline className="mt-6 text-[38px] sm:text-[50px] lg:text-[58px]">
              <span id="wwd-title">
                We connect the dots.
                <br />
                <span className="italic text-stone">Then we build what's missing.</span>
              </span>
            </Headline>
            <div className="mt-8 max-w-xl space-y-4 text-[15.5px] leading-relaxed text-stone">
              <p>
                We look at your business as a whole, identifying what needs to change across strategy, processes, and technology.
              </p>
              <p>
                Sometimes the answer is a clearer direction or a better way of working. Sometimes it means connecting applications or building a new system.
              </p>
              <p className="text-ivory">We focus on what your business needs, not technology for its own sake.</p>
            </div>
          </Reveal>

          <Reveal delay={0.05} className="lg:col-span-5 lg:col-start-8 lg:pt-4">
            <dl className="divide-y divide-ivory/10 border-y border-ivory/10">
              {CAPABILITIES.map((c) => (
                <div key={c.term} className="grid grid-cols-[96px_1fr] gap-4 py-6 sm:grid-cols-[120px_1fr]">
                  <dt className="font-display text-[22px] leading-tight text-ember">{c.term}</dt>
                  <dd className="text-[14.5px] leading-relaxed text-stone">{c.body}</dd>
                </div>
              ))}
            </dl>
          </Reveal>
        </div>

        <Reveal className="mt-20 lg:mt-28">
          <BeforeAfter />
        </Reveal>
      </div>
    </section>
  )
}

const CAPABILITIES = [
  { term: 'Strategy', body: 'Establish clear direction, identify growth opportunities, and define measurable business objectives.' },
  { term: 'Processes', body: 'Improve how work gets done, reduce inefficiencies, and create repeatable ways of operating.' },
  { term: 'Technology', body: 'Connect existing systems, automate workflows, and build custom software where your business needs it.' },
]
