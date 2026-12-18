import React, { useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { ArrowUp, Check } from 'lucide-react'

import type { Project } from '../../shared/bsg/data/projects'
import type { Assignment } from '../../shared/bsg/data/engineering'
import { Button, SimulatedTag } from '../../shared/bsg/ui'
import { navigate } from '../../shared/bsg/router'
import { createStore, useStore } from '../../shared/bsg/store'

import { replyFor, seedFor, type Message } from './scriptedReplies'

/** Conversation per project, kept for the session so it survives navigation. */
const convoStore = createStore<{ byProject: Record<string, Message[]> }>({ byProject: {} })

const SUGGESTIONS = ['Where do we stand?', 'What should we do about int-02?', 'Why is ai-02 on o3?', 'Will we stay within budget?', 'Is be-03 ready to accept?']

type Props = { project: Project; assignments: Assignment[] }

export function Conversation({ project, assignments }: Props) {
  const reduce = useReducedMotion()
  const stored = useStore(convoStore, (s) => s.byProject[project.id])
  const messages = stored ?? seedFor(project, assignments)
  const [draft, setDraft] = useState('')
  const [thinking, setThinking] = useState(false)
  const end = useRef<HTMLDivElement>(null)

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'nearest' })
  }, [messages.length, thinking])

  const push = (m: Message) =>
    convoStore.set((s) => ({ byProject: { ...s.byProject, [project.id]: [...(s.byProject[project.id] ?? seedFor(project, assignments)), m] } }))

  const send = (text: string) => {
    const t = text.trim()
    if (!t || thinking) return
    push({ id: `m${Date.now()}`, role: 'operator', text: t })
    setDraft('')
    setThinking(true)
    setTimeout(() => {
      push(replyFor(t, project, assignments))
      setThinking(false)
    }, 650)
  }

  const markDone = (id: string, label: string) =>
    convoStore.set((s) => ({
      byProject: {
        ...s.byProject,
        [project.id]: (s.byProject[project.id] ?? []).map((m) => (m.id === id ? { ...m, done: label } : m)),
      },
    }))

  return (
    <section className="flex min-w-0 flex-col rounded-lg border border-line bg-surface lg:sticky lg:top-5 lg:h-[calc(100vh-220px)] lg:min-h-[520px]">
      <header className="flex items-center justify-between gap-2 border-b border-line px-4 py-2.5">
        <h2 className="text-sm font-semibold">Management conversation</h2>
        <SimulatedTag />
      </header>

      <div className="min-h-[320px] flex-1 space-y-4 overflow-y-auto px-4 py-4">
        {messages.map((m) => (
          <motion.div
            key={m.id}
            initial={reduce ? false : { opacity: 0, y: 4 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.18, ease: [0.23, 1, 0.32, 1] }}
            className={m.role === 'operator' ? 'flex justify-end' : ''}
          >
            {m.role === 'operator' ? (
              <div className="max-w-[85%] rounded-lg bg-subtle px-3 py-2 text-[13px]">{m.text}</div>
            ) : (
              <div className="min-w-0">
                <div className="mb-1 text-2xs font-medium text-ink-3">Product Manager</div>
                <div className="space-y-1.5 text-[13px] leading-relaxed">
                  {m.text.split('\n').map((line, i) => (
                    <p key={i}>{line}</p>
                  ))}
                </div>
                {m.refs && m.refs.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {m.refs.map((r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => navigate({ name: 'assignment', projectId: project.id, assignmentId: r })}
                        className="rounded border border-line px-1.5 py-0.5 font-mono text-2xs text-ink-2 transition-colors duration-150 hover:border-line-strong hover:text-ink"
                      >
                        {r}
                      </button>
                    ))}
                  </div>
                )}
                {m.proposal &&
                  (m.done ? (
                    <div className="mt-2 flex items-center gap-1.5 text-xs text-ok">
                      <Check size={13} /> {m.done}
                    </div>
                  ) : (
                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {m.proposal.map((p) => (
                        <Button
                          key={p.label}
                          size="sm"
                          variant={p.primary ? 'primary' : 'secondary'}
                          onClick={() => markDone(m.id, p.run())}
                        >
                          {p.label}
                        </Button>
                      ))}
                    </div>
                  ))}
              </div>
            )}
          </motion.div>
        ))}
        <AnimatePresence>
          {thinking && (
            <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }} className="text-xs text-ink-3">
              Reading project state…
            </motion.div>
          )}
        </AnimatePresence>
        <div ref={end} />
      </div>

      <div className="border-t border-line px-3 pb-3 pt-2.5">
        <div className="mb-2 flex gap-1.5 overflow-x-auto pb-0.5">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => send(s)}
              className="h-6 shrink-0 whitespace-nowrap rounded-md border border-line px-2 text-2xs text-ink-2 transition-colors duration-150 hover:border-line-strong hover:text-ink"
            >
              {s}
            </button>
          ))}
        </div>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            send(draft)
          }}
          className="flex items-end gap-2 rounded-md border border-line bg-surface px-2.5 py-1.5 focus-within:border-line-strong"
        >
          <textarea
            value={draft}
            rows={1}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey) {
                e.preventDefault()
                send(draft)
              }
            }}
            placeholder="Ask, challenge a decision, or give an instruction"
            className="max-h-28 min-h-[22px] flex-1 resize-none bg-transparent py-0.5 text-[13px] outline-none placeholder:text-ink-3"
          />
          <button
            type="submit"
            aria-label="Send"
            disabled={!draft.trim() || thinking}
            className="flex size-6 shrink-0 items-center justify-center rounded bg-accent text-white transition-[background-color,opacity] duration-150 hover:bg-accent-strong disabled:opacity-40"
          >
            <ArrowUp size={14} />
          </button>
        </form>
        <p className="mt-1.5 text-2xs text-ink-3">Instructions are written to the project state and decision register, not kept as chat history.</p>
      </div>
    </section>
  )
}
