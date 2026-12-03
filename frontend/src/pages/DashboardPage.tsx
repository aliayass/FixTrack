import { Link } from 'react-router-dom'
import type { ServiceOrderListItemResponse, StaffResponse } from '../types'
import { listServiceOrders } from '../api/serviceOrders'
import { listTechnicians } from '../api/staff'
import { useAuth } from '../auth/AuthContext'
import { useAsync } from '../hooks/useAsync'
import { agingThresholdDays, boardStatuses, openStatuses, statusMeta } from '../lib/status'
import { daysInShop, formatStamp, initials } from '../lib/format'
import { deviceIcon } from '../lib/devices'
import { buttonClass } from '../components/ui/buttonStyles'
import { PageHeader } from '../components/ui/Card'
import { ErrorAlert } from '../components/ui/EmptyState'
import { Icon } from '../components/ui/Icon'
import { PageLoader } from '../components/ui/Spinner'
import { StatusBadge } from '../components/ui/StatusBadge'
import { RepairTag } from '../components/service/RepairTag'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

function Counter({ label, value, tone = 'default', to }: { label: string; value: number; tone?: 'default' | 'warn' | 'ok'; to: string }) {
  const color = tone === 'warn' ? 'text-danger' : tone === 'ok' ? 'text-emerald-700 dark:text-emerald-400' : 'text-fg'
  return (
    <Link to={to} className="group flex-1 px-5 py-4 hover:bg-surface-muted/60">
      <p className="font-mono text-[10.5px] tracking-[0.14em] text-subtle uppercase">{label}</p>
      <p className={`mt-1 font-condensed text-[34px] leading-none font-semibold tabular-nums ${color}`}>{String(value).padStart(2, '0')}</p>
    </Link>
  )
}

export function DashboardPage() {
  useDocumentTitle('Atölye panosu')
  const { user, hasRole } = useAuth()
  const canCreate = hasRole('Admin', 'Receptionist')
  // Personel listesi (GET /api/users) yalnızca Admin ve Receptionist'e açık; teknisyen için istenmez.
  const { data, loading, error, reload } = useAsync(
    () => Promise.all([listServiceOrders(), canCreate ? listTechnicians() : Promise.resolve([])]),
    [canCreate],
  )
  const isTechnician = hasRole('Technician')
  const orders = data?.[0]

  return (
    <>
      <PageHeader
        eyebrow={`Vardiya · ${user?.name ?? ''}`}
        title="Atölye panosu"
        description="Tezgâhtaki cihazlar, bulundukları aşamaya göre."
        actions={
          canCreate && (
            <Link to="/service-orders/new" className={buttonClass('primary')}>
              <Icon name="plus" className="size-4" />
              Cihaz kabul et
            </Link>
          )
        }
      />

      {loading && !orders && <PageLoader />}
      {error && <ErrorAlert message={error} onRetry={reload} />}

      {data && isTechnician && user && <TechnicianBanner orders={data[0]} userId={user.userId} />}
      {data && <Board orders={data[0]} technicians={canCreate ? data[1] : []} />}
    </>
  )
}

function Board({ orders, technicians }: { orders: ServiceOrderListItemResponse[]; technicians: StaffResponse[] }) {
  const open = orders.filter((o) => openStatuses.includes(o.status))
  const late = open.filter((o) => daysInShop(o.receivedAt) > agingThresholdDays)
  const todayKey = new Date().toDateString()
  const receivedToday = orders.filter((o) => new Date(o.receivedAt).toDateString() === todayKey).length
  const closed = orders
    .filter((o) => o.status === 'Delivered' || o.status === 'Canceled')
    .slice(0, 4)

  return (
    <div className="space-y-8">
      {/* Sayaç şeridi */}
      <div className="flex flex-col divide-y divide-dashed rounded-md border bg-surface sm:flex-row sm:divide-x sm:divide-y-0">
        <Counter label="Atölyede" value={open.length} to="/service-orders" />
        <Counter label="Bugün kabul" value={receivedToday} to="/service-orders?status=Received" />
        <Counter label="Teslime hazır" value={orders.filter((o) => o.status === 'ReadyForPickup').length} tone="ok" to="/service-orders?status=ReadyForPickup" />
        <Counter label={`${agingThresholdDays} günü aşan`} value={late.length} tone={late.length ? 'warn' : 'default'} to="/service-orders" />
      </div>

      {/* Teknisyen yükü: kimin tezgâhında kaç iş var */}
      {technicians.length > 0 && (
        <section aria-label="Teknisyen yükü" className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {technicians.map((tech) => {
            const jobs = orders.filter(
              (o) => o.assignedTechnician?.technicianId === tech.userId && (openStatuses.includes(o.status) || o.status === 'ReadyForPickup'),
            )
            return (
              <div key={tech.userId} className="flex items-center gap-3 rounded-md border bg-surface px-4 py-3">
                <span className="flex size-9 items-center justify-center rounded-[3px] bg-fg font-mono text-[11px] font-semibold text-canvas">
                  {initials(tech.fullName)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{tech.fullName}</p>
                  <div className="mt-1 flex gap-0.5" aria-hidden="true">
                    {Array.from({ length: 6 }, (_, i) => (
                      <span key={i} className={`h-2 flex-1 rounded-[1px] ${i < jobs.length ? (jobs.length >= 5 ? 'bg-danger' : 'bg-fg/70') : 'bg-border'}`} />
                    ))}
                  </div>
                </div>
                <span className="font-condensed text-2xl font-semibold tabular-nums">{jobs.length}</span>
              </div>
            )
          })}
          {(() => {
            const unassigned = orders.filter((o) => openStatuses.includes(o.status) && !o.assignedTechnician).length
            return (
              <Link
                to="/service-orders?status=Received"
                className={`flex items-center gap-3 rounded-md border border-dashed px-4 py-3 ${unassigned ? 'border-amber-500/70 bg-amber-500/10' : 'bg-surface'}`}
              >
                <Icon name="alert" className={`size-5 ${unassigned ? 'text-amber-600' : 'text-subtle'}`} />
                <span className="flex-1 text-sm font-medium">Atanmamış iş</span>
                <span className="font-condensed text-2xl font-semibold tabular-nums">{unassigned}</span>
              </Link>
            )
          })()}
        </section>
      )}

      {/* Pano: her durum bir sütun, her servis bir askı etiketi */}
      <section aria-label="Atölye panosu">
        <div className="-mx-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
          <div className="grid min-w-[980px] grid-cols-5 gap-3">
            {boardStatuses.map((status) => {
              const items = orders.filter((o) => o.status === status)
              const meta = statusMeta[status]
              return (
                <div key={status} className="flex flex-col rounded-md bg-surface-muted/70">
                  <div className="flex items-center justify-between border-b-2 border-border-strong px-3 pt-3 pb-2">
                    <span className="flex items-center gap-2">
                      <span className={`size-2 rounded-[2px] ${meta.dot}`} />
                      <span className="font-mono text-[11px] font-semibold tracking-[0.1em] uppercase">{meta.short}</span>
                    </span>
                    <span className="font-mono text-[11px] text-subtle tabular-nums">{String(items.length).padStart(2, '0')}</span>
                  </div>
                  <div className="flex min-h-40 flex-1 flex-col gap-2.5 p-2.5">
                    {items.length === 0 ? (
                      <p className="m-auto font-mono text-[11px] tracking-wider text-subtle uppercase">Boş</p>
                    ) : (
                      items.map((order) => <RepairTag key={order.serviceOrderId} order={order} />)
                    )}
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Son kapanan işler */}
      <section>
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-[13px] font-semibold tracking-[0.08em] uppercase">Son kapanan işler</h2>
          <Link to="/service-orders?status=Delivered" className="text-sm font-medium text-brand hover:underline">
            Teslim edilenler
          </Link>
        </div>
        <ul className="divide-y divide-dashed rounded-md border bg-surface">
          {closed.map((order) => (
            <li key={order.serviceOrderId}>
              <Link
                to={`/service-orders/${order.serviceOrderId}`}
                className="flex items-center gap-4 px-4 py-3 hover:bg-surface-muted/60"
              >
                <Icon name={deviceIcon(order.deviceType)} className="size-[18px] shrink-0 text-subtle" />
                <span className="min-w-0 flex-1 truncate text-sm">
                  <span className="font-medium">
                    {order.brand} {order.model}
                  </span>
                  <span className="text-muted"> · {order.customerFullName}</span>
                </span>
                <span className="hidden font-mono text-xs text-subtle sm:inline">{formatStamp(order.receivedAt)}</span>
                <StatusBadge status={order.status} />
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}

function TechnicianBanner({ orders, userId }: { orders: ServiceOrderListItemResponse[]; userId: string }) {
  const mine = orders.filter((o) => o.assignedTechnician?.technicianId === userId && openStatuses.includes(o.status))
  return (
    <Link
      to="/my-services"
      className="mb-6 flex items-center gap-4 rounded-md border-l-4 border-brand bg-surface px-5 py-4 hover:bg-surface-muted/60"
    >
      <Icon name="wrench" className="size-6 text-brand" />
      <div className="flex-1">
        <p className="font-semibold">Tezgâhınızda {mine.length} açık iş var</p>
        <p className="text-sm text-muted">{mine.filter((o) => o.status === 'Received').length} cihaz teşhis bekliyor.</p>
      </div>
      <Icon name="chevronRight" className="size-5 text-subtle" />
    </Link>
  )
}
