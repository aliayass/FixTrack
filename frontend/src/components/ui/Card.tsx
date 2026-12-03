import type { ReactNode } from 'react'

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-md border bg-surface ${className}`}>{children}</section>
}

// Form/fiş bölüm başlığı: "01  MÜŞTERİ" gibi numaralı, mono etiketli.
export function CardHeader({
  title,
  action,
  description,
  index,
  className = '',
}: {
  title: string
  action?: ReactNode
  description?: string
  index?: string
  className?: string
}) {
  return (
    <div className={`flex items-center justify-between gap-4 border-b border-dashed px-5 py-3 ${className}`}>
      <div className="flex min-w-0 items-baseline gap-3">
        {index && <span className="font-mono text-xs font-medium text-brand">{index}</span>}
        <div className="min-w-0">
          <h2 className="text-[13px] font-semibold tracking-[0.08em] uppercase">{title}</h2>
          {description && <p className="mt-0.5 text-xs text-muted">{description}</p>}
        </div>
      </div>
      {action}
    </div>
  )
}

export function PageHeader({
  title,
  description,
  actions,
  back,
  eyebrow,
}: {
  title: ReactNode
  description?: ReactNode
  actions?: ReactNode
  back?: ReactNode
  eyebrow?: ReactNode
}) {
  return (
    <div className="mb-6 border-b border-border-strong pb-5">
      {back}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          {eyebrow && (
            <p className="mb-1 font-mono text-[11px] font-medium tracking-[0.14em] text-subtle uppercase">{eyebrow}</p>
          )}
          <h1 className="text-[28px] leading-tight font-semibold tracking-tight">{title}</h1>
          {description && <div className="mt-1 text-sm text-muted">{description}</div>}
        </div>
        {actions && <div className="flex shrink-0 flex-wrap gap-2">{actions}</div>}
      </div>
    </div>
  )
}

// Henüz backend'i olmayan özellikler için etiket.
export function ComingSoonBadge() {
  return (
    <span className="inline-flex items-center rounded-[3px] border border-dashed border-brand/60 px-1.5 py-px font-mono text-[10px] font-medium tracking-wider text-brand uppercase">
      Yakında
    </span>
  )
}
