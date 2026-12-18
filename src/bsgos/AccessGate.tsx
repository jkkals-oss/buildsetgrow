import React, { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react'
import { ArrowLeft, LockKeyhole, LoaderCircle } from 'lucide-react'
import { auth } from './auth'
import { isAuthorizedOperator, isOperatorEmail, normalizeEmail } from './auth-policy'
import { OperatorContext } from './OperatorContext'

const Workspace = lazy(() => import('./Workspace'))

export default function AccessGate() {
  const [operator, setOperator] = useState<string | null>(null)
  const [checking, setChecking] = useState(true)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const epoch = useRef(0)
  const signingIn = useRef(false)

  const verify = useCallback(async () => {
    const request = ++epoch.current
    if (!auth) { setOperator(null); setChecking(false); return false }
    try {
      const { data, error: failure } = await auth.auth.getUser()
      if (request !== epoch.current) return false
      const valid = !failure && isAuthorizedOperator(data.user)
      setOperator(valid ? normalizeEmail(data.user!.email!) : null)
      setChecking(false)
      return valid
    } catch {
      if (request === epoch.current) { setOperator(null); setChecking(false) }
      return false
    }
  }, [])

  useEffect(() => {
    void verify()
    if (!auth) return
    const { data } = auth.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        epoch.current++
        setOperator(null)
        setChecking(false)
      } else if (!signingIn.current) {
        // Do not await Supabase Auth inside its auth-state callback.
        setTimeout(() => { if (!signingIn.current) void verify() }, 0)
      }
    })
    const onFocus = () => { if (!signingIn.current) void verify() }
    window.addEventListener('focus', onFocus)
    const interval = window.setInterval(onFocus, 60_000)
    return () => {
      epoch.current++
      data.subscription.unsubscribe()
      window.removeEventListener('focus', onFocus)
      window.clearInterval(interval)
    }
  }, [verify])

  async function signIn(event: React.FormEvent) {
    event.preventDefault()
    if (!auth || busy) return
    const address = normalizeEmail(email)
    setError('')
    if (!isOperatorEmail(address) || !password) {
      setError('Email or password is incorrect.')
      return
    }
    signingIn.current = true
    setBusy(true)
    try {
      const { error: failure } = await auth.auth.signInWithPassword({ email: address, password })
      if (failure || !(await verify())) {
        await auth.auth.signOut({ scope: 'local' })
        setOperator(null)
        setError('Email or password is incorrect, or access has not been granted.')
      }
    } catch {
      setOperator(null)
      setError('Unable to sign in. Please try again.')
    } finally {
      setPassword('')
      signingIn.current = false
      setBusy(false)
    }
  }

  async function signOut() {
    epoch.current++
    setOperator(null)
    setPassword('')
    try { await auth?.auth.signOut({ scope: 'local' }) }
    finally {
      window.localStorage.removeItem('bsgos-auth-v1')
      window.location.replace('/bsgOS/')
    }
  }

  if (checking) return <main className="grid min-h-screen place-items-center bg-canvas text-ink"><LoaderCircle aria-label="Checking session" className="animate-spin" /></main>
  if (operator) return <OperatorContext.Provider value={{ email: operator, signOut }}>
    <Suspense fallback={<main className="grid min-h-screen place-items-center bg-canvas text-ink"><LoaderCircle aria-label="Loading bsgOS" className="animate-spin" /></main>}>
      <Workspace />
    </Suspense>
  </OperatorContext.Provider>
  return <main className="min-h-screen bg-ink text-ivory flex flex-col justify-center px-5 py-12">
    <div className="mx-auto w-full max-w-md">
      <a href="/" className="inline-flex items-center gap-2 text-sm text-stone hover:text-terracotta"><ArrowLeft size={15} /> BuildSetGrow</a>
      <div className="mt-9 mb-5">
        <p className="font-display text-4xl text-ivory">bsg<span className="text-terracotta">OS</span></p>
        <p className="mt-2 text-stone">Internal engineering workspace</p>
      </div>
      <form onSubmit={signIn} className="rounded-2xl border border-ivory/15 bg-website-panel p-7" aria-label="Sign in to bsgOS">
        <h1 className="font-display text-3xl text-ivory">Sign in</h1>
        <p className="mt-2 mb-6 text-sm text-stone">Restricted to authorized BuildSetGrow operators.</p>
        {!auth && <p role="alert" className="rounded-md border border-ivory/15 p-3 text-sm text-stone mb-4">Authentication is not configured. Access is disabled.</p>}
        {error && <p role="alert" className="rounded-md border border-terracotta/50 p-3 text-sm text-ivory mb-4">{error}</p>}
        <label htmlFor="bsgos-email" className="block text-sm text-ivory mb-2">Work email</label>
        <input id="bsgos-email" autoComplete="username" type="email" required value={email} onChange={e => setEmail(e.target.value)} className="w-full rounded-md border border-ivory/20 bg-ink px-3 py-2.5 text-ivory outline-none focus:border-terracotta" />
        <label htmlFor="bsgos-password" className="block text-sm text-ivory mt-5 mb-2">Password</label>
        <input id="bsgos-password" autoComplete="current-password" type="password" required value={password} onChange={e => setPassword(e.target.value)} className="w-full rounded-md border border-ivory/20 bg-ink px-3 py-2.5 text-ivory outline-none focus:border-terracotta" />
        <button type="submit" disabled={!auth || busy} className="mt-6 flex w-full items-center justify-center gap-2 rounded-md bg-accent px-4 py-3 font-medium text-white hover:bg-accent-strong disabled:opacity-50">
          {busy ? <LoaderCircle size={16} className="animate-spin" /> : <LockKeyhole size={16} />}{busy ? 'Signing in…' : 'Sign in'}
        </button>
      </form>
    </div>
  </main>
}
