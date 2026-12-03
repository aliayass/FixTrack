import type { ServiceStatus } from '../../types'
import { statusMeta } from '../../lib/status'

// Durum "mührü": servis fişine basılmış kaşe görünümü.
// animate: büyük mühür ilk göründüğünde "basılma" animasyonu oynatır.
export function StatusBadge({ status, size = 'sm', animate = false }: { status: ServiceStatus; size?: 'sm' | 'md' | 'lg'; animate?: boolean }) {
  const meta = statusMeta[status]
  const sizes = {
    sm: 'px-1.5 py-[1px] text-[10.5px] border',
    md: 'px-2 py-0.5 text-xs border-[1.5px]',
    lg: 'px-3 py-1.5 text-sm border-2 -rotate-3 outline outline-1 outline-offset-2 outline-current/40',
  }
  return (
    <span
      className={`inline-flex items-center rounded-[3px] font-mono font-semibold tracking-[0.06em] whitespace-nowrap uppercase ${meta.stamp} ${sizes[size]} ${animate ? 'animate-stamp' : ''}`}
    >
      {meta.label}
    </span>
  )
}
