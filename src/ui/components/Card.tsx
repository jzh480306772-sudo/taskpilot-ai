import type { ReactNode } from 'react'

interface CardProps {
  title?: string
  subtitle?: string
  headerBadge?: ReactNode
  headerAction?: ReactNode
  headerActionClassName?: string
  children: ReactNode
  className?: string
  bodyClassName?: string
}

export function Card({
  title,
  subtitle,
  headerBadge,
  headerAction,
  headerActionClassName = '',
  children,
  className = '',
  bodyClassName = 'p-5',
}: CardProps) {
  const hasHeader = Boolean(title || subtitle || headerBadge || headerAction)

  return (
    <section className={`tp-surface rounded-xl ${className}`}>
      {hasHeader && (
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-400/10 px-5 py-4">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              {title && (
                <h2 className="text-[15px] font-semibold tracking-tight text-[#EEF1F7]">
                  {title}
                </h2>
              )}
              {headerBadge}
            </div>
            {subtitle && (
              <p className="mt-1 text-xs leading-relaxed text-[#8E99B0]">{subtitle}</p>
            )}
          </div>
          {headerAction && <div className={`shrink-0 ${headerActionClassName}`}>{headerAction}</div>}
        </header>
      )}
      <div className={bodyClassName}>{children}</div>
    </section>
  )
}
