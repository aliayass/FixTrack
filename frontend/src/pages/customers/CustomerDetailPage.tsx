import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import type { CustomerResponse } from '../../types'
import { getCustomer } from '../../api/customers'
import { listServiceOrders } from '../../api/serviceOrders'
import { useAuth } from '../../auth/AuthContext'
import { useAsync } from '../../hooks/useAsync'
import { openStatuses } from '../../lib/status'
import { formatDate, formatStamp } from '../../lib/format'
import { deviceIcon } from '../../lib/devices'
import { Button } from '../../components/ui/Button'
import { buttonClass } from '../../components/ui/buttonStyles'
import { Card, CardHeader, PageHeader } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { Icon } from '../../components/ui/Icon'
import { PageLoader } from '../../components/ui/Spinner'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { useToast } from '../../components/ui/toastContext'
import { CustomerFormModal } from './CustomerFormModal'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'

function BackLink() {
  return (
    <Link to="/customers" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-fg">
      <Icon name="arrowLeft" className="size-4" />
      Müşteriler
    </Link>
  )
}

export function CustomerDetailPage() {
  useDocumentTitle('Müşteri kartı')
  const { customerId = '' } = useParams()
  const { hasRole } = useAuth()
  const toast = useToast()
  const { data, loading, error, reload } = useAsync(
    () => Promise.all([getCustomer(customerId), listServiceOrders(undefined, customerId)]),
    [customerId],
  )
  const [editing, setEditing] = useState(false)
  const [edited, setEdited] = useState<CustomerResponse | null>(null)

  if (loading && !data) return <PageLoader />
  if (error || !data) {
    return (
      <>
        <BackLink />
        <Card>
          <EmptyState icon="users" title="Müşteri bulunamadı" description={error ?? undefined} />
        </Card>
      </>
    )
  }

  const [loaded, orders] = data
  const customer = edited?.customerId === loaded.customerId ? edited : loaded
  const canEdit = hasRole('Admin', 'Receptionist')
  const open = orders.filter((o) => openStatuses.includes(o.status) || o.status === 'ReadyForPickup')
  const lastVisit = orders[0]?.receivedAt

  return (
    <>
      <PageHeader
        back={<BackLink />}
        eyebrow="Müşteri kartı"
        title={customer.fullName}
        description={<span className="font-mono">{customer.phoneNumber}</span>}
        actions={
          canEdit && (
            <>
              <Button variant="secondary" icon="pencil" onClick={() => setEditing(true)}>
                Düzenle
              </Button>
              <Link to={`/service-orders/new?customerId=${customer.customerId}`} className={buttonClass('primary')}>
                <Icon name="plus" className="size-4" />
                Cihaz kabul et
              </Link>
            </>
          )
        }
      />

      <div className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[320px_minmax(0,1fr)]">
        <div className="space-y-6">
          <Card>
            <CardHeader title="İletişim" />
            <dl className="space-y-3 px-5 py-4 text-sm">
              <div>
                <dt className="font-mono text-[10.5px] tracking-[0.12em] text-subtle uppercase">Telefon</dt>
                <dd className="mt-0.5 font-mono">
                  <a href={`tel:${customer.phoneNumber.replaceAll(' ', '')}`} className="hover:text-brand hover:underline">
                    {customer.phoneNumber}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[10.5px] tracking-[0.12em] text-subtle uppercase">E-posta</dt>
                <dd className="mt-0.5 break-all">
                  {customer.email ? (
                    <a href={`mailto:${customer.email}`} className="hover:text-brand hover:underline">
                      {customer.email}
                    </a>
                  ) : (
                    <span className="text-muted">Yok</span>
                  )}
                </dd>
              </div>
              <div>
                <dt className="font-mono text-[10.5px] tracking-[0.12em] text-subtle uppercase">Kayıt</dt>
                <dd className="mt-0.5 font-mono text-[13px]">{formatDate(customer.createdAt)}</dd>
              </div>
            </dl>
          </Card>

          <div className="grid grid-cols-3 divide-x divide-dashed rounded-md border bg-surface">
            {[
              ['Toplam', orders.length],
              ['Açık', open.length],
              ['Kapanan', orders.length - open.length],
            ].map(([label, value]) => (
              <div key={label} className="px-4 py-3">
                <p className="font-mono text-[10.5px] tracking-[0.12em] text-subtle uppercase">{label}</p>
                <p className="mt-0.5 font-condensed text-2xl font-semibold tabular-nums">{String(value).padStart(2, '0')}</p>
              </div>
            ))}
          </div>
          {lastVisit && <p className="px-1 font-mono text-[11px] text-subtle">Son ziyaret: {formatStamp(lastVisit)}</p>}
        </div>

        <Card>
          <CardHeader title="Servis geçmişi" description="Bu müşterinin getirdiği tüm cihazlar" />
          {orders.length === 0 ? (
            <EmptyState icon="clipboard" title="Henüz servis kaydı yok" description="İlk cihaz kabul edildiğinde burada görünecek." />
          ) : (
            <ul className="divide-y divide-dashed">
              {orders.map((order) => (
                <li key={order.serviceOrderId}>
                  <Link to={`/service-orders/${order.serviceOrderId}`} className="flex items-center gap-3 px-5 py-3.5 hover:bg-surface-muted/60">
                    <Icon name={deviceIcon(order.deviceType)} className="size-5 shrink-0 text-subtle" />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold">
                        {order.brand} {order.model}
                      </span>
                      <span className="block font-mono text-[11.5px] text-muted">
                        {order.serviceNumber} · {formatStamp(order.receivedAt)}
                      </span>
                    </span>
                    {order.assignedTechnician && (
                      <span className="hidden text-xs text-muted md:inline">{order.assignedTechnician.fullName}</span>
                    )}
                    <StatusBadge status={order.status} />
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <CustomerFormModal
        open={editing}
        customer={customer}
        onClose={() => setEditing(false)}
        onSaved={(saved) => {
          setEditing(false)
          setEdited(saved)
          toast.show('Müşteri bilgileri güncellendi.')
          reload()
        }}
      />
    </>
  )
}
