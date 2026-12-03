import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { listCustomers } from '../../api/customers'
import { listServiceOrders } from '../../api/serviceOrders'
import { useAsync } from '../../hooks/useAsync'
import { deviceIcon } from '../../lib/devices'
import { trSearch } from '../../lib/format'
import { Icon, type IconName } from '../ui/Icon'
import { StatusBadge } from '../ui/StatusBadge'
import { Spinner } from '../ui/Spinner'
import type { ServiceStatus } from '../../types'

interface Result {
  key: string
  to: string
  icon: IconName
  title: string
  meta: string
  status?: ServiceStatus
}

// Her ekrandan hızlı arama (Ctrl+K). Barkod okuyucu klavye gibi yazıp Enter'a bastığı için
// fişteki barkod okutulunca servis numarası tam eşleşir ve iş emri doğrudan açılır.
export function QuickSearch({ open, onClose }: { open: boolean; onClose: () => void }) {
  if (!open) return null
  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]">
      <div className="absolute inset-0 animate-fade-in bg-black/55" onClick={onClose} />
      <SearchPanel onClose={onClose} />
    </div>
  )
}

function SearchPanel({ onClose }: { onClose: () => void }) {
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [highlight, setHighlight] = useState(0)
  const { data, loading } = useAsync(() => Promise.all([listServiceOrders(), listCustomers()]), [])

  useEffect(() => {
    inputRef.current?.focus()
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [onClose])

  const q = trSearch(query.trim())
  const digits = query.replace(/\D/g, '')
  const results: Result[] = []
  if (data && q) {
    const [orders, customers] = data
    for (const o of orders) {
      const hay = [o.serviceNumber, o.brand, o.model, o.customerFullName, o.assignedTechnician?.fullName ?? ''].map(trSearch)
      if (hay.some((h) => h.includes(q))) {
        results.push({
          key: o.serviceOrderId,
          to: `/service-orders/${o.serviceOrderId}`,
          icon: deviceIcon(o.deviceType),
          title: `${o.brand} ${o.model}`,
          meta: `${o.serviceNumber} · ${o.customerFullName}`,
          status: o.status,
        })
      }
    }
    const customerHits = customers.filter(
      (c) => trSearch(c.fullName).includes(q) || (digits.length >= 3 && c.phoneNumber.replace(/\D/g, '').includes(digits)),
    )
    for (const c of customerHits) {
      results.push({ key: c.customerId, to: `/customers/${c.customerId}`, icon: 'user', title: c.fullName, meta: c.phoneNumber })
    }
  }
  const shown = results.slice(0, 8)

  function go(to: string) {
    onClose()
    navigate(to)
  }

  function submit() {
    // Barkod / elle yazılmış tam servis numarası önceliklidir.
    const exact = data?.[0].find((o) => o.serviceNumber.toLowerCase() === query.trim().toLowerCase())
    if (exact) return go(`/service-orders/${exact.serviceOrderId}`)
    if (shown[highlight]) go(shown[highlight].to)
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Hızlı arama"
      className="relative w-full max-w-xl animate-pop-in overflow-hidden rounded-md border border-border-strong bg-surface shadow-[0_24px_60px_-20px_rgb(0_0_0_/0.5)]"
    >
      <div className="flex items-center gap-3 border-b border-dashed px-4">
        <Icon name="search" className="size-5 text-subtle" />
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value)
            setHighlight(0)
          }}
          onKeyDown={(e) => {
            if (e.key === 'ArrowDown') {
              e.preventDefault()
              setHighlight((h) => Math.min(h + 1, shown.length - 1))
            } else if (e.key === 'ArrowUp') {
              e.preventDefault()
              setHighlight((h) => Math.max(h - 1, 0))
            } else if (e.key === 'Enter') {
              e.preventDefault()
              submit()
            }
          }}
          placeholder="Servis no, cihaz, müşteri veya telefon… (barkod okutabilirsiniz)"
          aria-label="Ara"
          className="h-14 flex-1 bg-transparent text-[15px] placeholder:text-subtle focus:outline-none"
        />
        {loading && <Spinner className="size-4 text-subtle" />}
        <kbd className="rounded-[3px] border border-border-strong px-1.5 py-0.5 font-mono text-[10px] text-subtle">ESC</kbd>
      </div>

      <div className="max-h-[50vh] overflow-y-auto p-1.5">
        {!q ? (
          <p className="px-3 py-6 text-center text-sm text-muted">
            Yazmaya başlayın. Tam servis numarası + <span className="font-mono">Enter</span> iş emrini doğrudan açar.
          </p>
        ) : shown.length === 0 ? (
          <p className="px-3 py-6 text-center text-sm text-muted">"{query}" için sonuç yok.</p>
        ) : (
          <ul role="listbox">
            {shown.map((r, i) => (
              <li
                key={r.key}
                role="option"
                aria-selected={i === highlight}
                onMouseEnter={() => setHighlight(i)}
                onClick={() => go(r.to)}
                className={`flex cursor-pointer items-center gap-3 rounded-[4px] px-3 py-2.5 ${i === highlight ? 'bg-surface-muted' : ''}`}
              >
                <Icon name={r.icon} className="size-[18px] shrink-0 text-subtle" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-semibold">{r.title}</span>
                  <span className="block truncate font-mono text-[11.5px] text-muted">{r.meta}</span>
                </span>
                {r.status ? <StatusBadge status={r.status} /> : <span className="font-mono text-[10px] tracking-wider text-subtle uppercase">müşteri</span>}
              </li>
            ))}
          </ul>
        )}
      </div>

      <div className="flex items-center gap-4 border-t bg-surface-muted/50 px-4 py-2 font-mono text-[10.5px] text-subtle">
        <span>↑↓ seç</span>
        <span>↵ aç</span>
        <span className="ml-auto">{results.length > shown.length ? `+${results.length - shown.length} sonuç daha` : ''}</span>
      </div>
    </div>
  )
}
