import React from 'react'

import { Eyebrow, Headline } from './ui'
import { Reveal } from './motion'
import { LeafCluster } from './leaves/LeafCluster'
import { AudienceProfiles } from './WhoWeHelp'

export function Problem() {
  return (
    <section aria-labelledby="problem-title" className="relative bg-ivory text-graphite">
      <LeafCluster preset="problemEdge" />
      <div className="relative mx-auto max-w-[1240px] px-5 sm:px-8" style={{ paddingBlock: 'clamp(64px, 7vw, 112px)' }}>
        <div className="grid gap-6 lg:grid-cols-12 lg:items-end lg:gap-10">
          <Reveal className="min-w-0 lg:col-span-6">
            <Eyebrow tone="light">Built for businesses in motion</Eyebrow>
            <Headline tone="light" className="mt-6 text-[38px] sm:text-[48px] lg:text-[54px]">
              <span id="problem-title">
                Your business has evolved. <span className="italic text-clay">Has the way you work kept up?</span>
              </span>
            </Headline>
          </Reveal>
          <Reveal delay={0.05} className="min-w-0 text-[16px] leading-relaxed text-graphite-2 lg:col-span-5 lg:col-start-8">
            <p>As established businesses grow, priorities become harder to set, resources are stretched, and everyday work becomes more complicated. We help you identify what needs to change and build the processes and systems to support your next stage of growth.</p>
          </Reveal>
        </div>
        <AudienceProfiles />
      </div>
    </section>
  )
}
