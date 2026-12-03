import type { ReactNode } from 'react'
import type { ServiceOrderResponse } from '../../types'
import { approvalMeta } from '../../lib/status'
import { formatDate, formatMoney, formatStamp, personName } from '../../lib/format'
import { LogoMark } from '../layout/Logo'
import { StatusBadge } from '../ui/StatusBadge'
import { Barcode } from './Barcode'

// Bu bileşenler ekranda görünmez; sadece yazdırırken (print:block) basılır.

function Section({ index, title, children }: { index: string; title: string; children: ReactNode }) {
  return (
    <section className="break-inside-avoid border-t border-dashed border-border-strong pt-2.5">
      <h3 className="mb-1.5 flex items-baseline gap-2 font-mono text-[9pt] font-semibold tracking-[0.1em] uppercase">
        <span className="text-brand">{index}</span>
        {title}
      </h3>
      {children}
    </section>
  )
}

function Pair({ label, value, mono = false }: { label: string; value: ReactNode; mono?: boolean }) {
  return (
    <div className="grid grid-cols-[30mm_1fr] gap-2 py-0.5 text-[9.5pt]">
      <span className="text-subtle">{label}</span>
      <span className={mono ? 'font-mono' : ''}>{value || '—'}</span>
    </div>
  )
}

// A5 müşteri nüshası.
export function PrintableTicket({ order }: { order: ServiceOrderResponse }) {
  const accessories = order.receivedAccessories || 'Aksesuar alınmadı'
  return (
    <div className="print-ticket hidden text-fg print:block">
      <header className="flex items-start justify-between gap-4 pb-3">
        <div className="flex items-center gap-2.5">
          <LogoMark className="size-10" />
          <div>
            <p className="font-condensed text-[15pt] leading-none font-bold">FixTrack</p>
            <p className="mt-1 font-mono text-[7.5pt] tracking-[0.18em] text-subtle uppercase">Teknik servis</p>
          </div>
        </div>
        <div className="text-right">
          <p className="font-mono text-[7.5pt] tracking-[0.18em] text-subtle uppercase">Servis fişi · Müşteri nüshası</p>
          <p className="mt-1 font-mono text-[14pt] font-semibold">{order.serviceNumber}</p>
          <Barcode value={order.serviceNumber} className="mt-1 ml-auto h-7 w-48" />
        </div>
      </header>

      <div className="mb-3 flex items-center justify-between rounded-[3px] border border-border-strong px-3 py-2 text-[9pt]">
        <span>
          <span className="text-subtle">Kabul: </span>
          <span className="font-mono">{formatStamp(order.receivedAt)}</span>
        </span>
        <span>
          <span className="text-subtle">Teslim alan: </span>
          {personName(order.createdByFullName)}
        </span>
        <StatusBadge status={order.status} size="md" />
      </div>

      <div className="space-y-3">
        <div className="grid grid-cols-2 gap-4">
          <Section index="01" title="Müşteri">
            <Pair label="Ad soyad" value={order.customerFullName} />
            <Pair label="Telefon" value={order.customerPhoneNumber} mono />
          </Section>
          <Section index="02" title="Cihaz">
            <Pair label="Tür" value={order.deviceType} />
            <Pair label="Marka / model" value={`${order.brand} ${order.model}`} />
            <Pair label="Seri no" value={order.serialNumber} mono />
          </Section>
        </div>

        <Section index="03" title="Arıza bildirimi">
          <p className="text-[10pt] leading-snug whitespace-pre-line">{order.customerComplaint}</p>
        </Section>

        <Section index="04" title="Teslim alma tutanağı">
          <Pair label="Fiziksel durum" value={order.physicalCondition} />
          <Pair label="Aksesuarlar" value={accessories} />
        </Section>

        {order.diagnosis && (
          <Section index="05" title="Teşhis ve teklif">
            <p className="text-[10pt] leading-snug">{order.diagnosis}</p>
            <div className="mt-1.5 grid grid-cols-3 gap-2 text-[9pt]">
              <span>
                <span className="text-subtle">Tahmini maliyet: </span>
                <span className="font-semibold">{order.estimatedCost != null ? formatMoney(order.estimatedCost) : '—'}</span>
              </span>
              <span>
                <span className="text-subtle">Tahmini bitiş: </span>
                {order.expectedCompletionAt ? formatDate(order.expectedCompletionAt) : '—'}
              </span>
              <span>
                <span className="text-subtle">Onay: </span>
                {approvalMeta[order.approvalDecision ?? 'NotRequested'].label}
              </span>
            </div>
          </Section>
        )}
      </div>

      <p className="mt-4 rounded-[3px] bg-surface-muted px-3 py-2 text-[8.5pt] leading-snug text-muted">
        Cihazınızı teslim alırken bu fişi ibraz ediniz. Servis durumunu fiş numarası ile sorabilirsiniz. Fişte yazan
        aksesuarlar dışında teslim alınan parça yoktur.
      </p>

      <div className="mt-8 grid grid-cols-2 gap-10 text-[8.5pt]">
        <div>
          <div className="border-b border-fg pb-6" />
          <p className="mt-1 text-subtle">Teslim alan · {personName(order.createdByFullName)}</p>
        </div>
        <div>
          <div className="border-b border-fg pb-6" />
          <p className="mt-1 text-subtle">Müşteri · {order.customerFullName}</p>
        </div>
      </div>
    </div>
  )
}

// Cihaza bağlanan askı etiketi (kesim çizgili, yaklaşık 80 × 45 mm).
export function PrintableTag({ order }: { order: ServiceOrderResponse }) {
  return (
    <div className="print-tag hidden print:block">
      <p className="mb-2 font-mono text-[7pt] text-subtle">✂ Kesim çizgisinden kesip cihaza bağlayın</p>
      <div className="relative w-[80mm] rounded-[2mm] border-[1.5px] border-dashed border-fg px-[4mm] pt-[6mm] pb-[3mm] text-fg">
        <span className="absolute top-[2mm] left-1/2 size-[3mm] -translate-x-1/2 rounded-full border border-fg" />
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="font-mono text-[6.5pt] tracking-[0.16em] text-subtle uppercase">FixTrack · Servis etiketi</p>
            <p className="font-mono text-[12pt] leading-tight font-semibold">{order.serviceNumber}</p>
          </div>
          <LogoMark className="size-7" />
        </div>
        <Barcode value={order.serviceNumber} className="mt-1.5 h-[9mm] w-full" />
        <div className="mt-2 border-t border-dashed border-border-strong pt-1.5 text-[8pt] leading-snug">
          <p className="font-semibold">
            {order.brand} {order.model}
          </p>
          <p>{order.customerFullName}</p>
          <p className="flex justify-between font-mono text-[7pt] text-subtle">
            <span>{order.customerPhoneNumber}</span>
            <span>{formatDate(order.receivedAt)}</span>
          </p>
        </div>
      </div>
    </div>
  )
}
