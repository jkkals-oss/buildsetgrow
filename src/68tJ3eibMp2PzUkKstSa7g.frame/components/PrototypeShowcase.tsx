import React from 'react'
import { ArrowRight, BrainCircuit, Network, Workflow } from 'lucide-react'
import { Button, Eyebrow, Headline } from './ui'
import { Reveal } from './motion'
import { BUSINESS_NEEDS } from './businessNeeds'

const ICONS = [BrainCircuit, Network, Workflow]

export function PrototypeShowcase() {
  return (
    <section aria-labelledby="needs-overview-title" className="border-t border-ivory/10 bg-ink">
      <div className="mx-auto max-w-[1240px] px-5 py-20 sm:px-8 lg:py-24">
        <Reveal className="grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-7">
            <Eyebrow>Your business needs</Eyebrow>
            <Headline className="mt-5 text-[38px] sm:text-[48px]"><span id="needs-overview-title">What does your business need <em className="text-ember">to move forward?</em></span></Headline>
          </div>
          <p className="text-[15.5px] leading-relaxed text-stone lg:col-span-5">We combine strategy, processes, and intelligent technology to address three fundamental business needs.</p>
        </Reveal>
        <div className="mt-12 grid gap-5 lg:grid-cols-3">
          {BUSINESS_NEEDS.map((need, index) => {
            const Icon = ICONS[index]
            return <Reveal key={need.id} delay={index * 0.05} className="h-full">
              <a href={'/your-business-needs#' + need.id} className="group flex h-full flex-col rounded-2xl border border-ivory/12 bg-ink-2 p-7 transition-colors hover:border-ember/60 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ember">
                <Icon size={25} strokeWidth={1.5} className="text-ember" aria-hidden />
                <p className="mt-6 text-[12px] font-semibold uppercase tracking-wider text-terracotta">{need.name}</p>
                <h3 className="mt-3 font-display text-[28px] font-light leading-tight text-ivory">{need.question}</h3>
                <p className="mt-4 flex-1 text-[14.5px] leading-relaxed text-stone">{need.summary}</p>
                <span className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-terracotta">Explore this need <ArrowRight size={15} aria-hidden /></span>
              </a>
            </Reveal>
          })}
        </div>
        <Reveal className="mt-9"><Button href="/your-business-needs" variant="ghost">Explore Your Business Needs <ArrowRight size={16} aria-hidden /></Button></Reveal>
      </div>
    </section>
  )
}
