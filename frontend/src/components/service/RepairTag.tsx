import { Link } from 'react-router-dom'
import type { ServiceOrderListItemResponse } from '../../types'
import { deviceIcon } from '../../lib/devices'
import { initials } from '../../lib/format'
import { Icon } from '../ui/Icon'
import { AgeBadge } from './AgeBadge'

// Atölye panosundaki "askı etiketi": cihaza takılan karton etiketin dijital karşılığı.
export function RepairTag({ order }: { order: ServiceOrderListItemResponse }) {
  return (
    <Link
      to={`/service-orders/${order.serviceOrderId}`}
      className="group relative block rounded-[4px] border border-border-strong bg-surface pt-4 pr-3 pb-3 pl-3 transition-[transform,border-color] hover:-translate-y-0.5 hover:border-fg/50"
    >
      {/* Etiket deliği */}
      <span className="absolute top-1.5 left-1/2 size-2.5 -translate-x-1/2 rounded-full border border-border-strong bg-canvas" aria-hidden="true" />
      <div className="flex items-center justify-between gap-2 border-b border-dashed pb-2">
        <span className="font-mono text-[11px] font-medium tracking-tight text-muted">{order.serviceNumber.slice(4)}</span>
        <AgeBadge receivedAt={order.receivedAt} />
      </div>
      <div className="mt-2.5 flex items-start gap-2.5">
        <Icon name={deviceIcon(order.deviceType)} className="mt-0.5 size-[18px] shrink-0 text-subtle group-hover:text-brand" />
        <div className="min-w-0">
          <p className="truncate text-sm leading-snug font-semibold">
            {order.brand} {order.model}
          </p>
          <p className="truncate text-xs text-muted">{order.customerFullName}</p>
        </div>
      </div>
      <div className="mt-2.5 flex items-center justify-end">
        {order.assignedTechnician ? (
          <span
            title={order.assignedTechnician.fullName}
            className="inline-flex items-center gap-1.5 font-mono text-[10.5px] text-muted"
          >
            <span className="flex size-5 items-center justify-center rounded-[3px] bg-fg font-semibold text-canvas">
              {initials(order.assignedTechnician.fullName)}
            </span>
            {order.assignedTechnician.fullName.split(' ')[0]}
          </span>
        ) : (
          <span className="font-mono text-[10.5px] tracking-wider text-amber-700 uppercase dark:text-amber-300">atanmadı</span>
        )}
      </div>
    </Link>
  )
}
