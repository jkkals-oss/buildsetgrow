/** Formatters shared by every screen, so figures read the same everywhere. */

export const usd = (n: number, digits = n < 100 ? 2 : 0) =>
  `$${n.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits })}`

/** 1_240_000 → "1.24M", 48_200 → "48.2K". */
export const tokens = (n: number) =>
  n >= 1e6 ? `${(n / 1e6).toFixed(2)}M` : n >= 1e3 ? `${(n / 1e3).toFixed(1)}K` : `${n}`

export const pct = (r: number, digits = 0) => `${(r * 100).toFixed(digits)}%`

/** Minutes → "26h 14m" / "42m". */
export const duration = (mins: number) => {
  const h = Math.floor(mins / 60)
  const m = Math.round(mins % 60)
  return h ? `${h}h ${String(m).padStart(2, '0')}m` : `${m}m`
}

/** The demo's fixed "now", so relative times are stable. */
export const DEMO_NOW = new Date('2025-06-12T11:30:00Z')

export const minutesSince = (iso: string) => Math.max(0, (DEMO_NOW.getTime() - new Date(iso).getTime()) / 60000)

export const shortDateTime = (iso: string) =>
  new Date(iso).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: 'UTC' })

export const shortSha = (sha: string) => sha.slice(0, 7)
