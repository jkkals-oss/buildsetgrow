import React from 'react'
import type { LucideIcon } from 'lucide-react'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'approve'
type Size = 'sm' | 'md'

type Props = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant
  size?: Size
  icon?: LucideIcon
  iconRight?: LucideIcon
}

const VARIANT: Record<Variant, string> = {
  primary: 'bg-accent text-white hover:bg-accent-strong border border-transparent',
  secondary: 'bg-surface text-ink border border-line hover:bg-subtle hover:border-line-strong',
  ghost: 'bg-transparent text-ink-2 border border-transparent hover:bg-hover hover:text-ink',
  danger: 'bg-surface text-err border border-line hover:bg-err-soft hover:border-err/30',
  approve: 'bg-ok text-white border border-transparent hover:bg-ok/90',
}

const SIZE: Record<Size, string> = {
  sm: 'h-7 px-2.5 text-xs gap-1.5',
  md: 'h-8 px-3 text-[13px] gap-2',
}

export function Button({ variant = 'secondary', size = 'md', icon: Icon, iconRight: IconRight, className = '', children, ...rest }: Props) {
  return (
    <button
      type="button"
      {...rest}
      className={`inline-flex shrink-0 items-center justify-center whitespace-nowrap rounded-md font-medium transition-[background-color,border-color,color,transform] duration-150 ease-out active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45 ${VARIANT[variant]} ${SIZE[size]} ${className}`}
    >
      {Icon && <Icon size={size === 'sm' ? 13 : 14} strokeWidth={1.75} />}
      {children}
      {IconRight && <IconRight size={size === 'sm' ? 13 : 14} strokeWidth={1.75} />}
    </button>
  )
}
