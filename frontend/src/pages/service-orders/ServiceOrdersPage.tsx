import { useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import type { ServiceStatus } from '../../types'
import { listServiceOrders } from '../../api/serviceOrders'
import { useAuth } from '../../auth/AuthContext'
import { useAsync } from '../../hooks/useAsync'
import { openStatuses, serviceStatuses, statusMeta } from '../../lib/status'
import { formatStamp, trSearch } from '../../lib/format'
import { deviceIcon } from '../../lib/devices'
import { buttonClass } from '../../components/ui/buttonStyles'
import { Card, PageHeader } from '../../components/ui/Card'
import { EmptyState, ErrorAlert } from '../../components/ui/EmptyState'
import { Icon } from '../../components/ui/Icon'
import { SearchInput } from '../../components/ui/SearchInput'
import { PageLoader } from '../../components/ui/Spinner'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { AgeBadge } from '../../components/service/AgeBadge'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'

function parseStatus(value: string | null): ServiceStatus | undefined {
  return serviceStatuses.find((s) => s === value)
}

export function ServiceOrdersPage() {
  useDocumentTitle('Servis defteri')
  const { hasRole } = useAuth()
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const status = parseStatus(searchParams.get('status'))
  const [query, setQuery] = useState('')

  // Durum filtresi API'ye gider (GET /api/serviceorders?status=...); arama ise istemci tarafında yapılır.
  const { data: orders, loading, error, reload } = useAsync(() => listServiceOrders(status), [status])

  const canCreate = hasRole('Admin', 'Receptionist')

  const filtered = (orders ?? []).filter((o) => {
    const q = trSearch(query.trim())
    if (!q) return true
    return [o.serviceNumber, o.customerFullName, o.brand, o.model, o.deviceType, o.assignedTechnician?.fullName ?? ''].some((v) => trSearch(v).includes(q))
  })

  function selectStatus(next: ServiceStatus | undefined) {
    setSearchParams(next ? { status: next } : {})
  }

  const tabs: { value: ServiceStatus | undefined; label: string }[] = [
    { value: undefined, label: 'Tümü' },
    ...serviceStatuses.map((s) => ({ value: s, label: statusMeta[s].label })),
  ]

  return (
    <>
      <PageHeader
        eyebrow="Kayıtlar"
        title="Servis defteri"
        description="Atölyeye giren her cihaz, kabul sırasına göre."
        actions={
          canCreate && (
            <Link to="/service-orders/new" className={buttonClass('primary')}>
              <Icon name="plus" className="size-4" />
              Cihaz kabul et
            </Link>
          )
        }
      />

      {/* Dosya sekmesi gibi durum filtreleri */}
      <div className="-mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <div className="flex w-max items-end gap-1 border-b border-border-strong" role="tablist" aria-label="Duruma göre filtrele">
          {tabs.map((tab) => {
            const active = tab.value === status
            return (
              <button
                key={tab.label}
                type="button"
                role="tab"
                aria-selected={active}
                // Mobilde yatay kayan listede seçili filtre görünür kalsın.
                ref={active ? (el) => el?.scrollIntoView({ inline: 'center', block: 'nearest' }) : undefined}
                onClick={() => selectStatus(tab.value)}
                className={`-mb-px inline-flex items-center gap-2 rounded-t-[5px] border px-3 py-2 text-[13px] font-medium whitespace-nowrap transition-colors ${
                  active
                    ? 'border-border-strong border-b-surface bg-surface text-fg'
                    : 'border-transparent text-muted hover:text-fg'
                }`}
              >
                {tab.value && <span className={`size-2 rounded-[2px] ${statusMeta[tab.value].dot}`} />}
                {tab.label}
              </button>
            )
          })}
        </div>
      </div>

      {error && (
        <div className="mt-4">
          <ErrorAlert message={error} onRetry={reload} />
        </div>
      )}

      <Card className="rounded-t-none border-t-0">
        <div className="flex flex-col gap-3 border-b border-dashed p-4 sm:flex-row sm:items-center sm:justify-between">
          <SearchInput value={query} onChange={setQuery} placeholder="Servis no, müşteri veya cihaz ara" />
          {orders && (
            <p className="font-mono text-xs tracking-wider text-subtle uppercase">
              <span className="text-fg tabular-nums">{String(filtered.length).padStart(2, '0')}</span> kayıt
            </p>
          )}
        </div>

        {error && !orders ? null : loading && !orders ? (
          <PageLoader />
        ) : filtered.length === 0 ? (
          <EmptyState
            icon="clipboard"
            title="Kayıt bulunamadı"
            description={
              query
                ? `"${query}" ile eşleşen servis kaydı yok.`
                : status
                  ? `"${statusMeta[status].label}" durumunda servis kaydı yok.`
                  : 'Henüz servis kaydı oluşturulmadı.'
            }
          />
        ) : (
          <>
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left font-mono text-[10.5px] tracking-[0.12em] whitespace-nowrap text-subtle uppercase">
                    <th className="px-4 py-2.5 font-medium">Servis no</th>
                    <th className="px-4 py-2.5 font-medium">Cihaz</th>
                    <th className="px-4 py-2.5 font-medium">Müşteri</th>
                    <th className="px-4 py-2.5 font-medium">Teknisyen</th>
                    <th className="px-4 py-2.5 font-medium">Kabul</th>
                    <th className="px-4 py-2.5 font-medium">Süre</th>
                    <th className="px-4 py-2.5 font-medium">Durum</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-dashed">
                  {filtered.map((order) => (
                    <tr
                      key={order.serviceOrderId}
                      onClick={() => navigate(`/service-orders/${order.serviceOrderId}`)}
                      className="group cursor-pointer hover:bg-surface-muted/60"
                    >
                      <td className="px-4 py-3">
                        <Link
                          to={`/service-orders/${order.serviceOrderId}`}
                          onClick={(e) => e.stopPropagation()}
                          className="font-mono text-[12.5px] font-medium whitespace-nowrap group-hover:text-brand"
                        >
                          {order.serviceNumber}
                        </Link>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-2.5">
                          <Icon name={deviceIcon(order.deviceType)} className="size-[18px] shrink-0 text-subtle" />
                          <div className="min-w-0">
                            <p className="font-medium whitespace-nowrap">
                              {order.brand} {order.model}
                            </p>
                            <p className="text-xs text-muted">{order.deviceType}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-muted">{order.customerFullName}</td>
                      <td className="px-4 py-3 whitespace-nowrap text-muted">
                        {order.assignedTechnician?.fullName ?? <span className="font-mono text-[11px] text-subtle">—</span>}
                      </td>
                      <td className="px-4 py-3 font-mono text-xs whitespace-nowrap text-muted">{formatStamp(order.receivedAt)}</td>
                      <td className="px-4 py-3">
                        {openStatuses.includes(order.status) || order.status === 'ReadyForPickup' ? (
                          <AgeBadge receivedAt={order.receivedAt} />
                        ) : (
                          <span className="font-mono text-[11px] text-subtle">kapandı</span>
                        )}
                      </td>
                      <td className="px-4 py-3">
                        <StatusBadge status={order.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <ul className="divide-y divide-dashed lg:hidden">
              {filtered.map((order) => (
                <li key={order.serviceOrderId}>
                  <Link to={`/service-orders/${order.serviceOrderId}`} className="block p-4 hover:bg-surface-muted/60">
                    <div className="flex items-center justify-between gap-3">
                      <span className="font-mono text-xs font-medium">{order.serviceNumber}</span>
                      <StatusBadge status={order.status} />
                    </div>
                    <div className="mt-2 flex items-start gap-2.5">
                      <Icon name={deviceIcon(order.deviceType)} className="mt-0.5 size-[18px] shrink-0 text-subtle" />
                      <div className="min-w-0 flex-1">
                        <p className="font-medium">
                          {order.brand} {order.model}
                        </p>
                        <p className="text-sm text-muted">{order.customerFullName}</p>
                      </div>
                      {(openStatuses.includes(order.status) || order.status === 'ReadyForPickup') && (
                        <AgeBadge receivedAt={order.receivedAt} />
                      )}
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>
    </>
  )
}
