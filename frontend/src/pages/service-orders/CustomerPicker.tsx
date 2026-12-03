import { useEffect, useRef, useState } from 'react'
import type { CustomerResponse } from '../../types'
import { initials, trSearch } from '../../lib/format'
import { Icon } from '../../components/ui/Icon'

interface CustomerPickerProps {
  id: string
  customers: CustomerResponse[]
  value: string
  onChange: (customerId: string) => void
  invalid?: boolean
}

// Aranabilir müşteri seçici (combobox).
export function CustomerPicker({ id, customers, value, onChange, invalid = false }: CustomerPickerProps) {
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [highlight, setHighlight] = useState(0)
  const rootRef = useRef<HTMLDivElement>(null)

  const selected = customers.find((c) => c.customerId === value)

  const q = trSearch(query.trim())
  const results = customers
    .filter((c) => !q || trSearch(c.fullName).includes(q) || c.phoneNumber.replaceAll(' ', '').includes(q.replaceAll(' ', '')))
    .slice(0, 8)

  useEffect(() => {
    if (!open) return
    const onClick = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('mousedown', onClick)
    return () => document.removeEventListener('mousedown', onClick)
  }, [open])

  function choose(customer: CustomerResponse) {
    onChange(customer.customerId)
    setQuery('')
    setOpen(false)
  }

  if (selected && !open) {
    return (
      <div className="flex items-center gap-3 rounded-[5px] border border-border-strong bg-surface-muted/50 p-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-[3px] border border-border-strong bg-surface-muted font-mono text-xs font-semibold text-muted">
          {initials(selected.fullName)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-medium">{selected.fullName}</p>
          <p className="truncate text-xs text-muted">
            {selected.phoneNumber}
            {selected.email && ` · ${selected.email}`}
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            setHighlight(0)
            setOpen(true)
          }}
          className="rounded-[5px] px-2.5 py-1.5 text-sm font-medium text-brand hover:bg-brand-soft"
        >
          Değiştir
        </button>
      </div>
    )
  }

  return (
    <div ref={rootRef} className="relative">
      <Icon name="search" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-subtle" />
      <input
        id={id}
        role="combobox"
        aria-expanded={open}
        aria-controls={`${id}-list`}
        aria-invalid={invalid || undefined}
        autoComplete="off"
        value={query}
        placeholder="Ad veya telefon ile ara…"
        onFocus={() => setOpen(true)}
        onChange={(e) => {
          setQuery(e.target.value)
          setHighlight(0)
          setOpen(true)
        }}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown') {
            e.preventDefault()
            setHighlight((h) => Math.min(h + 1, results.length - 1))
          } else if (e.key === 'ArrowUp') {
            e.preventDefault()
            setHighlight((h) => Math.max(h - 1, 0))
          } else if (e.key === 'Enter' && open && results[highlight]) {
            e.preventDefault()
            choose(results[highlight])
          } else if (e.key === 'Escape') {
            setOpen(false)
          }
        }}
        className={`block h-10 w-full rounded-[5px] border bg-surface pr-3 pl-9 text-sm placeholder:text-subtle focus:ring-4 focus:ring-ring focus:outline-none ${
          invalid ? 'border-danger' : 'border-border-strong focus:border-brand'
        }`}
      />
      {open && (
        <ul
          id={`${id}-list`}
          role="listbox"
          className="absolute z-20 mt-1.5 max-h-72 w-full animate-pop-in overflow-y-auto rounded-[5px] border bg-surface p-1 shadow-[0_12px_30px_-12px_rgb(0_0_0_/0.4)]"
        >
          {results.length === 0 ? (
            <li className="px-3 py-6 text-center text-sm text-muted">Eşleşen müşteri yok. Sağ üstten yeni müşteri ekleyebilirsiniz.</li>
          ) : (
            results.map((customer, index) => (
              <li
                key={customer.customerId}
                role="option"
                aria-selected={customer.customerId === value}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(customer)}
                onMouseEnter={() => setHighlight(index)}
                className={`flex cursor-pointer items-center gap-3 rounded-[5px] px-3 py-2 ${index === highlight ? 'bg-surface-muted' : ''}`}
              >
                <span className="flex size-8 shrink-0 items-center justify-center rounded-[3px] border border-border-strong bg-surface-muted font-mono text-[11px] font-semibold text-muted">
                  {initials(customer.fullName)}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{customer.fullName}</span>
                  <span className="block truncate text-xs text-muted">{customer.phoneNumber}</span>
                </span>
                {customer.customerId === value && <Icon name="check" className="size-4 text-brand" />}
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  )
}
