import type { ReactNode } from 'react'

export type BadgeTone =
  | 'accent'
  | 'eligible'
  | 'warning'
  | 'excluded'
  | 'demo'
  | 'neutral'

const TONE_CLASSES: Record<BadgeTone, string> = {
  accent: 'bg-[#7F89CF]/14 text-[#B6BDEF] border-[#7F89CF]/30',
  eligible: 'bg-[#4EA88C]/12 text-[#7ACBB0] border-[#4EA88C]/30',
  warning: 'bg-[#C99A52]/12 text-[#E2BA7B] border-[#C99A52]/30',
  excluded: 'bg-[#C76B78]/12 text-[#E398A2] border-[#C76B78]/30',
  demo: 'bg-[#9486D1]/14 text-[#C2B7EE] border-[#9486D1]/35',
  neutral: 'bg-slate-400/8 text-slate-300 border-slate-400/18',
}

interface BadgeProps {
  tone?: BadgeTone
  children: ReactNode
  className?: string
  dot?: boolean
}

export function Badge({ tone = 'neutral', children, className = '', dot = false }: BadgeProps) {
  return (
    <span
      className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md border px-2 py-0.5 text-xs font-medium tracking-tight ${TONE_CLASSES[tone]} ${className}`}
    >
      {dot && (
        <span
          className="h-1.5 w-1.5 shrink-0 rounded-full bg-current opacity-85"
          aria-hidden="true"
        />
      )}
      {children}
    </span>
  )
}
