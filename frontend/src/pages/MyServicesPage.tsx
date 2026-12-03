import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { ServiceOrderListItemResponse, ServiceOrderResponse, ServiceStatus } from '../types'
import { getServiceOrder, listMyServiceOrders } from '../api/serviceOrders'
import { errorMessage } from '../api/errors'
import { useAuth } from '../auth/AuthContext'
import { useAsync } from '../hooks/useAsync'
import { statusMeta, transitionAction } from '../lib/status'
import { deviceIcon } from '../lib/devices'
import { Button } from '../components/ui/Button'
import { buttonClass } from '../components/ui/buttonStyles'
import { Card, PageHeader } from '../components/ui/Card'
import { EmptyState, ErrorAlert } from '../components/ui/EmptyState'
import { Icon } from '../components/ui/Icon'
import { PageLoader } from '../components/ui/Spinner'
import { StatusBadge } from '../components/ui/StatusBadge'
import { useToast } from '../components/ui/toastContext'
import { AgeBadge } from '../components/service/AgeBadge'
import { ChangeStatusModal } from '../components/service/ChangeStatusModal'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

// Teknisyenin kendisine atanan işler (Faz 1.5: GET /api/serviceorders/mine).
// İşler "şimdi ne yapmalıyım" sırasına göre gruplanır.
const groups: { status: ServiceStatus; title: string; hint: string }[] = [
  { status: 'Received', title: 'İncelenecek', hint: 'Teşhis bekleyen yeni cihazlar' },
  { status: 'Repairing', title: 'Tezgâhta', hint: 'Onarımı süren işler' },
  { status: 'Diagnosed', title: 'Teşhis edildi', hint: 'Onay gerekip gerekmediğine karar verin' },
  { status: 'WaitingForApproval', title: 'Müşteri yanıtında', hint: 'Resepsiyon müşteriyle görüşüyor' },
  { status: 'ReadyForPickup', title: 'Teslime hazır', hint: 'Müşteri bekleniyor' },
]

const quickNext: Partial<Record<ServiceStatus, ServiceStatus>> = {
  Diagnosed: 'Repairing',
  Repairing: 'ReadyForPickup',
}

export function MyServicesPage() {
  useDocumentTitle('Tezgâhım')
  const { user } = useAuth()
  const toast = useToast()
  const { data: jobs, loading, error, reload } = useAsync(listMyServiceOrders, [])
  const [active, setActive] = useState<{ order: ServiceOrderResponse; next: ServiceStatus } | null>(null)
  const [opening, setOpening] = useState<string | null>(null)

  async function openAction(job: ServiceOrderListItemResponse, next: ServiceStatus) {
    setOpening(job.serviceOrderId)
    try {
      setActive({ order: await getServiceOrder(job.serviceOrderId), next })
    } catch (err) {
      toast.show(errorMessage(err), 'error')
    } finally {
      setOpening(null)
    }
  }

  const openCount = (jobs ?? []).filter((j) => j.status !== 'Delivered' && j.status !== 'Canceled').length

  return (
    <>
      <PageHeader
        eyebrow={`Teknisyen · ${user?.name ?? ''}`}
        title="Tezgâhım"
        description={jobs ? `Size atanmış ${openCount} açık iş.` : 'Size atanan servis kayıtları.'}
      />

      {loading && !jobs && <PageLoader />}
      {error && <ErrorAlert message={error} onRetry={reload} />}

      {jobs && openCount === 0 && (
        <Card>
          <EmptyState icon="wrench" title="Tezgâh boş" description="Size atanmış açık iş yok. Yönetici veya resepsiyon atama yaptığında burada görünecek." />
        </Card>
      )}

      {jobs && openCount > 0 && (
        <div className="space-y-7">
          {groups.map((group) => {
            const items = jobs.filter((j) => j.status === group.status)
            if (items.length === 0) return null
            return (
              <section key={group.status}>
                <div className="mb-2.5 flex items-baseline gap-3">
                  <span className={`size-2 rounded-[2px] ${statusMeta[group.status].dot}`} />
                  <h2 className="text-[13px] font-semibold tracking-[0.08em] uppercase">{group.title}</h2>
                  <span className="font-mono text-[11px] text-subtle">{String(items.length).padStart(2, '0')}</span>
                  <span className="hidden text-xs text-muted sm:inline">— {group.hint}</span>
                </div>
                <ul className="divide-y divide-dashed rounded-md border bg-surface">
                  {items.map((job) => {
                    // Tezgâhtan hızlı ilerletilebilen adımlar; onay/teslim resepsiyonun işi.
                    const next = quickNext[job.status]
                    return (
                      <li key={job.serviceOrderId} className="flex flex-col gap-3 px-4 py-3.5 sm:flex-row sm:items-center">
                        <Link to={`/service-orders/${job.serviceOrderId}`} className="flex min-w-0 flex-1 items-center gap-3 hover:text-brand">
                          <span className="flex size-10 shrink-0 items-center justify-center rounded-[3px] border border-border-strong text-subtle">
                            <Icon name={deviceIcon(job.deviceType)} className="size-5" />
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-semibold">
                              {job.brand} {job.model}
                            </span>
                            <span className="block truncate font-mono text-[11.5px] text-muted">
                              {job.serviceNumber} · {job.customerFullName}
                            </span>
                          </span>
                        </Link>
                        <div className="flex items-center justify-between gap-3 sm:justify-end">
                          <AgeBadge receivedAt={job.receivedAt} />
                          <StatusBadge status={job.status} />
                          {next ? (
                            <Button size="sm" variant="ink" loading={opening === job.serviceOrderId} onClick={() => openAction(job, next)}>
                              {transitionAction[next]}
                            </Button>
                          ) : job.status === 'Received' ? (
                            <Link to={`/service-orders/${job.serviceOrderId}`} className={buttonClass('ink', 'sm')}>
                              Teşhis gir
                            </Link>
                          ) : (
                            <span className="w-[120px] text-right font-mono text-[10.5px] tracking-wider text-subtle uppercase">bekleniyor</span>
                          )}
                        </div>
                      </li>
                    )
                  })}
                </ul>
              </section>
            )
          })}
        </div>
      )}

      {active && (
        <ChangeStatusModal
          open
          order={active.order}
          initialStatus={active.next}
          onClose={() => setActive(null)}
          onChanged={(updated) => {
            setActive(null)
            toast.show(`${updated.brand} ${updated.model}: ${statusMeta[updated.status].label}`)
            reload()
          }}
        />
      )}
    </>
  )
}
