import React, { useState } from 'react'
import { GitBranch, RefreshCw } from 'lucide-react'
import { auth } from '../../auth'
import { Button, StatusBadge } from '../../shared/bsg/ui'

type Repository = { id: number; fullName: string; private: boolean; defaultBranch: string }
type Result = { status: 'connected'; access: 'metadata-read'; repositories: Repository[]; total: number; truncated: boolean }
const messages: Record<string, string> = {
  NOT_CONFIGURED: 'GitHub App credentials are not configured on the server.',
  INVALID_APP_KEY: 'The server could not use the configured GitHub App key.',
  GITHUB_AUTH_FAILED: 'GitHub rejected the installation authentication. Check the app and installation IDs and key.',
  GITHUB_SCOPE_MISMATCH: 'GitHub returned unexpected permissions. The connection was blocked.',
  GITHUB_READ_FAILED: 'GitHub repository discovery failed. Check the selected installation and permissions.',
  UNAUTHORIZED: 'Your session could not be verified. Sign in again.',
  FORBIDDEN: 'Your account does not have the required operator grant.',
  ORIGIN_DENIED: 'This preview origin is not approved for the connector.',
}
function isResult(data: unknown): data is Result {
  if (!data || typeof data !== 'object') return false
  const r = data as Result
  return r.status === 'connected' && r.access === 'metadata-read' && Number.isSafeInteger(r.total) &&
    typeof r.truncated === 'boolean' && Array.isArray(r.repositories) && r.repositories.every(repo =>
      Number.isSafeInteger(repo.id) && typeof repo.fullName === 'string' && typeof repo.private === 'boolean' && typeof repo.defaultBranch === 'string')
}
export default function GitHubConnection() {
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<Result | null>(null)
  const [error, setError] = useState('')
  async function verify() {
    if (busy || !auth) return
    setBusy(true); setResult(null); setError('')
    try {
      const { data, error: failure } = await auth.functions.invoke('bsgos-github-status', { method: 'POST' })
      if (failure) {
        let code = ''
        try { code = (await failure.context?.json())?.code ?? '' } catch { /* no provider body shown */ }
        setError(messages[code] || 'Connection not verified. Confirm the server function is deployed and configured.')
      } else if (isResult(data)) setResult(data)
      else setError('Unexpected server response. Connection not verified.')
    } catch { setError('Connection not verified. Check the server configuration.') }
    finally { setBusy(false) }
  }
  return <section className="rounded-lg border border-line bg-surface p-4">
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div className="flex items-start gap-2">
        <GitBranch size={18} className="mt-0.5 text-ink-3" />
        <div><h2 className="font-medium">GitHub</h2>
          <p className="mt-1 text-xs text-ink-2">Private GitHub App · repository metadata only · no write access</p>
        </div>
      </div>
      <StatusBadge tone={result ? 'ok' : 'idle'} label={result ? 'Connected · verified' : busy ? 'Verifying' : 'Not verified'} />
    </div>
    <div className="mt-4 flex flex-wrap items-center gap-3">
      <Button variant="primary" icon={RefreshCw} disabled={busy || !auth} onClick={() => void verify()}>{busy ? 'Verifying…' : 'Verify connection'}</Button>
      <a href="https://github.com/settings/apps" target="_blank" rel="noopener noreferrer" className="text-xs font-medium text-accent-strong hover:underline">Manage GitHub Apps</a>
    </div>
    {error && <p role="alert" className="mt-3 rounded-md border border-line bg-canvas p-3 text-xs text-ink-2">{error}</p>}
    {!result && !error && <p className="mt-3 text-xs text-ink-3">Install the dedicated app on selected repositories and configure its credentials in server secrets. No credentials are entered here.</p>}
    {result && <div className="mt-4">
      <p className="mb-2 text-xs text-ink-2">{result.repositories.length} of {result.total} accessible repositories{result.truncated ? ' · listing capped' : ''}</p>
      {result.repositories.length === 0 ? <p className="text-xs text-ink-3">No repositories selected for this installation.</p> : <ul className="divide-y divide-line rounded-md border border-line">
        {result.repositories.map(repo => <li key={repo.id} className="flex flex-wrap items-center justify-between gap-2 px-3 py-2">
          <a href={`https://github.com/${repo.fullName}`} target="_blank" rel="noopener noreferrer" className="font-medium hover:underline">{repo.fullName}</a>
          <span className="text-xs text-ink-3">{repo.private ? 'Private' : 'Public'} · {repo.defaultBranch}</span>
        </li>)}
      </ul>}
      <p className="mt-2 text-2xs text-ink-3">Verified for this session only. No project imports or engineering actions were started.</p>
    </div>}
  </section>
}
