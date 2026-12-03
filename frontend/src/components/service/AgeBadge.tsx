import { agingThresholdDays } from '../../lib/status'
import { daysInShop } from '../../lib/format'

// Cihazın atölyede kaçıncı gününde olduğunu gösterir; eşik aşılırsa uyarı rengine döner.
export function AgeBadge({ receivedAt, compact = false }: { receivedAt: string; compact?: boolean }) {
  const days = daysInShop(receivedAt)
  const late = days > agingThresholdDays
  return (
    <span
      title={late ? `${agingThresholdDays} günü aştı` : 'Atölyedeki gün sayısı'}
      className={`inline-flex items-center gap-1 font-mono text-[11px] font-medium whitespace-nowrap ${late ? 'text-danger' : 'text-subtle'}`}
    >
      {late && <span className="size-1.5 rounded-full bg-danger" />}
      {compact ? `${days}g` : `${days}. gün`}
    </span>
  )
}
