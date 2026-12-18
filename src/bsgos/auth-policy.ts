/** Both the account address and a server-managed administrator grant are required. */
export const OPERATORS = ['jasleen@buildsetgrow.com', 'adam@buildsetgrow.com'] as const
export const normalizeEmail = (value: string) => value.trim().toLowerCase()
export const isOperatorEmail = (email: string) => OPERATORS.some((value) => value === normalizeEmail(email))

export function isAuthorizedOperator(user: {
  email?: string
  email_confirmed_at?: string
  app_metadata?: Record<string, unknown>
} | null | undefined): boolean {
  return Boolean(user?.email && isOperatorEmail(user.email) && user.email_confirmed_at && user.app_metadata?.bsgos_access === true)
}
