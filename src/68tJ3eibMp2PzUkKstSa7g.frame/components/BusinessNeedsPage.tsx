import React, { useEffect } from 'react'
import { ArrowLeft, ArrowRight, BrainCircuit, Network, Workflow, Compass, Layers, ChevronRight } from 'lucide-react'
import { Header } from './Header'
import { Footer } from './Footer'
import { Button, Eyebrow, Headline } from './ui'
import { Reveal } from './motion'
import { BUSINESS_NEEDS } from './businessNeeds'

const ICONS = [BrainCircuit, Network, Workflow]
const APPROACH = [
  { name: 'Strategy', detail: 'Know where to go.', Icon: Compass },
  { name: 'Processes', detail: 'Improve how you work.', Icon: Workflow },
  { name: 'Technology', detail: 'Build what enables it.', Icon: Layers },
]

export function BusinessNeedsPage() {
  useEffect(() => {
    document.title = 'Your Business Needs | BuildSetGrow'
    const metadata = [
      ['name', 'description', 'Explore how BuildSetGrow combines strategy, processes, and technology to help growing businesses make better decisions, find the right options, and improve operations.'],
      ['property', 'og:title', 'Your Business Needs | BuildSetGrow'],
      ['property', 'og:url', 'https://buildsetgrow.com/your-business-needs'],
    ]
    for (const [attr, key, value] of metadata) {
      let meta = document.querySelector<HTMLMetaElement>('meta[' + attr + '="' + key + '"]')
      if (!meta) { meta = document.createElement('meta'); meta.setAttribute(attr, key); document.head.appendChild(meta) }
      meta.content = value
    }
    const hash = window.location.hash.slice(1)
    if (hash) {
      const element = document.getElementById(hash)
      if (element) element.scrollIntoView({ block: 'start' })
    }
  }, [])

  return (
    <div className="relative min-h-screen overflow-x-clip bg-ink font-sans text-ivory selection:bg-ember/30">
      <a href="#needs-main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-md focus:bg-ivory focus:px-4 focus:py-2 focus:text-graphite">Skip to content</a>
      <Header />
      <main id="needs-main">
        <section id="top" className="relative overflow-hidden border-b border-ivory/10">
          <div aria-hidden className="pointer-events-none absolute inset-0" style={{ background: 'radial-gradient(65% 75% at 85% 25%, rgba(198,106,61,0.17), transparent 75%)' }} />
          <div className="relative mx-auto max-w-[1240px] px-5 pb-20 pt-16 sm:px-8 lg:pb-28 lg:pt-24">
            <Reveal>
              <a href="/" className="mb-10 inline-flex items-center gap-2 text-[13px] text-stone hover:text-ember"><ArrowLeft size={15} aria-hidden /> Back to home</a>
              <Eyebrow>Your business needs</Eyebrow>
              <Headline as="h1" className="mt-7 max-w-[1020px] text-[46px] sm:text-[65px] lg:text-[78px]">Your business has ambitions. <em className="text-ember">Let's build the foundation to achieve them.</em></Headline>
              <p className="mt-8 max-w-3xl text-[17px] leading-relaxed text-stone">Growth requires more than new technology. It requires the right strategy, effective processes, and systems that work together. We help you bring all three into alignment.</p>
            </Reveal>
            <div className="mt-12 grid gap-4 sm:grid-cols-3">
              {APPROACH.map(({name, detail, Icon}) => <div key={name} className="rounded-2xl border border-ivory/12 bg-ink-2 p-6">
                <Icon size={22} strokeWidth={1.5} className="text-ember" aria-hidden />
                <h2 className="mt-4 font-display text-[26px] text-ivory">{name}</h2><p className="mt-2 text-sm text-stone">{detail}</p>
              </div>)}
            </div>
          </div>
        </section>
        <nav aria-label="Business needs" className="border-b border-ivory/10 bg-ink-2">
          <div className="mx-auto grid max-w-[1240px] gap-2 px-5 py-4 sm:grid-cols-3 sm:px-8">
            {BUSINESS_NEEDS.map(need => <a key={need.id} href={'#' + need.id} className="flex items-center justify-between gap-2 rounded-lg px-3 py-3 text-sm font-medium text-ivory hover:bg-ivory/5 hover:text-terracotta">{need.name}<ChevronRight size={15} aria-hidden /></a>)}
          </div>
        </nav>
        {BUSINESS_NEEDS.map((need, i) => {
          const Icon = ICONS[i]
          const light = i === 1
          return <section key={need.id} id={need.id} aria-labelledby={need.id + '-title'} className={'scroll-mt-24 py-20 sm:py-24 lg:py-28 ' + (light ? 'bg-ivory text-graphite' : 'border-b border-ivory/10 bg-ink text-ivory')}>
            <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
              <div className="grid gap-12 lg:grid-cols-12">
                <Reveal className="lg:col-span-5">
                  <Icon size={30} strokeWidth={1.5} className={light ? 'mb-6 text-clay' : 'mb-6 text-ember'} aria-hidden />
                  <Eyebrow tone={light ? 'light' : 'dark'}>{'0' + (i+1)} / {need.name}</Eyebrow>
                  <Headline tone={light ? 'light' : 'dark'} className="mt-5 text-[38px] sm:text-[50px]"><span id={need.id + '-title'}>{need.title}</span></Headline>
                  <p className={'mt-8 text-sm font-semibold ' + (light ? 'text-clay' : 'text-terracotta')}>Does this sound like your business?</p>
                  <ul className="mt-5 space-y-4">
                    {need.challenges.map(q => <li key={q} className={'flex gap-3 text-[15px] leading-relaxed ' + (light ? 'text-graphite-2' : 'text-stone')}><ChevronRight size={16} className={'mt-1 shrink-0 ' + (light ? 'text-clay' : 'text-ember')} aria-hidden />{q}</li>)}
                  </ul>
                </Reveal>
                <Reveal delay={0.05} className="lg:col-span-6 lg:col-start-7">
                  <div className={'rounded-3xl border p-7 sm:p-9 ' + (light ? 'border-graphite/15 bg-paper/60' : 'border-ivory/12 bg-ink-2')}>
                    <h3 className="font-display text-[27px]">How we help</h3>
                    <dl className="mt-5">
                      {[['Strategy',need.strategy], ['Processes',need.processes], ['Technology',need.technology]].map(([label, detail]) => <div key={label} className={'border-t py-5 ' + (light ? 'border-graphite/12' : 'border-ivory/10')}>
                        <dt className={'text-sm font-semibold ' + (light ? 'text-clay' : 'text-terracotta')}>{label}</dt>
                        <dd className={'mt-2 text-[15px] leading-relaxed ' + (light ? 'text-graphite-2' : 'text-stone')}>{detail}</dd>
                      </div>)}
                    </dl>
                    <div className={'border-l-2 pl-4 ' + (light ? 'border-clay' : 'border-ember')}><p className="text-[12px] font-semibold uppercase tracking-wider">What this can enable</p><p className={'mt-2 text-[15px] leading-relaxed ' + (light ? 'text-graphite-2' : 'text-stone')}>{need.outcome}</p></div>
                  </div>
                </Reveal>
              </div>
            </div>
          </section>
        })}
        <section className="border-t border-ivory/10 bg-ink-2 py-20 sm:py-24">
          <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
            <Reveal>
              <Eyebrow>One connected approach</Eyebrow>
              <Headline className="mt-5 max-w-3xl text-[38px] sm:text-[50px]">Your business may need one of these capabilities. <em className="text-ember">Or all three.</em></Headline>
              <p className="mt-5 max-w-2xl text-[15.5px] leading-relaxed text-stone">Identify what to pursue, find the right options and resources, and put the plan into practice. Measure the results to inform your next decisions. We combine these capabilities where they serve your objectives.</p>
            </Reveal>
            <div className="mt-10 grid gap-3 sm:grid-cols-3">
              {['Identify the right opportunities.', 'Find the right options and resources.', 'Coordinate and manage execution.'].map((step, i) => <div key={step} className="rounded-2xl border border-ivory/10 p-6"><p className="text-xs font-semibold uppercase tracking-wider text-terracotta">{BUSINESS_NEEDS[i].name}</p><p className="mt-3 font-display text-[24px] leading-snug">{step}</p></div>)}
            </div>
            <div className="mt-5 border-l-2 border-ember pl-5 text-sm text-stone">Measure results and use what you learn to improve.</div>
          </div>
        </section>
        <section className="bg-ink py-20 sm:py-28">
          <div className="mx-auto max-w-[1240px] px-5 sm:px-8">
            <Headline className="max-w-4xl text-[40px] sm:text-[58px]">We don't start with technology. <em className="text-ember">We start with your business.</em></Headline>
            <p className="mt-6 max-w-2xl text-[16px] leading-relaxed text-stone">Together, we'll determine what needs to change, what needs to be connected, and what needs to be built.</p>
            <div className="mt-9 flex flex-col gap-3 sm:flex-row"><Button href="/#contact">Let's Talk About Your Business <ArrowRight size={16} aria-hidden /></Button><Button href="/how-we-work" variant="ghost">How We Work</Button></div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  )
}
