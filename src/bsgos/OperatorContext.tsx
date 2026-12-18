import { createContext, useContext } from 'react'

export type Operator = { email: string; signOut: () => Promise<void> }
export const OperatorContext = createContext<Operator | null>(null)
export function useOperator() {
  const value = useContext(OperatorContext)
  if (!value) throw new Error('bsgOS operator context is absent')
  return value
}
