import { useState, type ReactNode } from 'react'
import { Link, useParams } from 'react-router-dom'
import type { ServiceOrderResponse, ServiceStatus } from '../../types'
import { getServiceOrder } from '../../api/serviceOrders'
import { useAuth } from '../../auth/AuthContext'
import { useAsync } from '../../hooks/useAsync'
import { agingThresholdDays, allowedTransitions, approvalMeta, statusMeta, transitionAction } from '../../lib/status'
import { daysInShop, formatDate, formatMoney, formatStamp, initials, personName } from '../../lib/format'
import { deviceIcon } from '../../lib/devices'
import { Button } from '../../components/ui/Button'
import { buttonClass } from '../../components/ui/buttonStyles'
import { Card, CardHeader } from '../../components/ui/Card'
import { EmptyState } from '../../components/ui/EmptyState'
import { Icon } from '../../components/ui/Icon'
import { PageLoader } from '../../components/ui/Spinner'
import { StatusBadge } from '../../components/ui/StatusBadge'
import { useToast } from '../../components/ui/toastContext'
import { Barcode } from '../../components/service/Barcode'
import { StatusStepper } from '../../components/service/StatusStepper'
import { ChangeStatusModal } from '../../components/service/ChangeStatusModal'
import { AssignTechnicianModal } from '../../components/service/AssignTechnicianModal'
import { DiagnosisModal } from '../../components/service/DiagnosisModal'
import { ApprovalModal } from '../../components/service/ApprovalModal'
import { PrintableTag, PrintableTicket } from '../../components/service/PrintSheets'
import { printDocument } from '../../lib/print'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'

function BackLink() {
  return (
    <Link to="/service-orders" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-fg">
      <Icon name="arrowLeft" className="size-4" />
      Servis defteri
    </Link>
  )
}

function Row({ label, children, mono = false }: { label: string; children: ReactNode; mono?: boolean }) {
  return (
    <div className="grid gap-1 py-2.5 sm:grid-cols-[150px_1fr] sm:gap-4">
      <dt className="text-[12px] font-medium tracking-[0.04em] text-subtle uppercase">{label}</dt>
      <dd className={`text-sm ${mono ? 'font-mono text-[13px]' : ''}`}>{children ?? <span className="text-subtle">—</span>}</dd>
    </div>
  )
}

// Teşhis/teklif ve müşteri onayı uçları backend'e eklenince true yapılır (ROADMAP: ihtiyaca göre).
const diagnosisFeatureReady = false

export function ServiceOrderDetailPage() {
  const { serviceOrderId = '' } = useParams()
  const { data, loading, error } = useAsync(() => getServiceOrder(serviceOrderId), [serviceOrderId])

  if (loading && !data) return <PageLoader />

  if (error || !data) {
    return (
      <>
        <BackLink />
        <Card>
          <EmptyState
            icon="clipboard"
            title="Servis kaydı bulunamadı"
            description={error ?? 'Kayıt silinmiş veya bağlantı hatalı olabilir.'}
            action={
              <Link to="/service-orders" className={buttonClass('secondary')}>
                Deftere dön
              </Link>
            }
          />
        </Card>
      </>
    )
  }

  return <WorkOrder key={data.serviceOrderId} initial={data} />
}

type Dialog = { kind: 'status'; initial?: ServiceStatus } | { kind: 'assign' } | { kind: 'diagnosis' } | { kind: 'approval' } | null

function WorkOrder({ initial }: { initial: ServiceOrderResponse }) {
  useDocumentTitle(initial.serviceNumber)
  const { hasRole, user } = useAuth()
  const toast = useToast()
  const [order, setOrder] = useState(initial)
  const [dialog, setDialog] = useState<Dialog>(null)
  // Sayfa ilk açıldığında değil, sadece durum değiştiğinde mühür animasyonu oynar.
  const [stamped, setStamped] = useState(false)

  const log = [...order.statusHistories].sort((a, b) => b.changedAt.localeCompare(a.changedAt))
  const isClosed = order.status === 'Delivered' || order.status === 'Canceled'
  const days = daysInShop(order.receivedAt, isClosed ? log[0]?.changedAt : undefined)
  const accessories = (order.receivedAccessories ?? '')
    .split(',')
    .map((a) => a.trim())
    .filter(Boolean)
  const delivered = order.statusHistories.find((h) => h.newStatus === 'Delivered')

  // Yetki tasarımı (backend ile uyumlu olacak şekilde):
  //   durum değiştirme → tüm roller [VAR]; atama → Admin; teşhis → Admin, Technician; müşteri kararı → Admin, Receptionist
  // Backend kuralı (K-18): atamayı Admin ve Receptionist yapar.
  const canAssign = hasRole('Admin', 'Receptionist')
  // Teşhis/teklif ve müşteri onayı backend'de henüz yok: düğmeler kapalı, bölüm "Yakında".
  const canDiagnose = diagnosisFeatureReady && hasRole('Admin', 'Technician')
  const canRecordApproval = diagnosisFeatureReady && hasRole('Admin', 'Receptionist')
  const isMine = order.assignedTechnician?.technicianId === user?.userId

  const nextSteps = allowedTransitions[order.status].filter((s) => s !== 'Canceled')
  const primaryNext = nextSteps[0]

  function updated(next: ServiceOrderResponse, message: string) {
    setOrder(next)
    setDialog(null)
    toast.show(message)
  }

  return (
    <>
      <PrintableTicket order={order} />
      <PrintableTag order={order} />

      {/* Ekran görünümü; yazdırırken gizlenir */}
      <div className="print:hidden">
        <div className="flex items-start justify-between gap-3">
          <BackLink />
          <div className="flex gap-2">
            <Button variant="ghost" size="sm" icon="printerSmall" onClick={() => printDocument('ticket')}>
              Fiş yazdır
            </Button>
            <Button variant="ghost" size="sm" icon="tag" onClick={() => printDocument('tag')}>
              Etiket
            </Button>
          </div>
        </div>

        {/* Fiş başlığı */}
        <Card>
          <div className="flex flex-col gap-6 p-5 sm:flex-row sm:items-start sm:justify-between sm:p-6">
            <div className="min-w-0">
              <p className="font-mono text-[10.5px] tracking-[0.18em] text-subtle uppercase">İş emri · Servis fişi</p>
              <h1 className="mt-1.5 font-mono text-2xl font-semibold tracking-tight sm:text-[28px]">{order.serviceNumber}</h1>
              <Barcode value={order.serviceNumber} className="mt-2 h-8 w-56 text-fg/85" />
              <p className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-[15px]">
                <Icon name={deviceIcon(order.deviceType)} className="size-5 text-subtle" />
                <span className="font-semibold">
                  {order.brand} {order.model}
                </span>
                <Link to={`/customers/${order.customerId}`} className="text-muted hover:text-brand hover:underline">
                  · {order.customerFullName}
                </Link>
              </p>
            </div>
            <div className="flex flex-col items-start gap-3 sm:items-end">
              {/* key: durum değişince bileşen yeniden oluşur ve mühür yeniden "basılır" */}
              <StatusBadge key={order.status} status={order.status} size="lg" animate={stamped} />
              <p className={`font-mono text-xs ${!isClosed && days > agingThresholdDays ? 'text-danger' : 'text-subtle'}`}>
                {isClosed ? `${days} günde kapandı` : `Atölyede ${days}. gün`}
              </p>
            </div>
          </div>

          <div className="ticket-notch border-t border-dashed border-border-strong" />

          <div className="px-5 pt-5 pb-5 sm:px-6">
            <StatusStepper status={order.status} histories={order.statusHistories} />
          </div>

          {/* Eylem çubuğu */}
          {!isClosed ? (
            <div className="flex flex-col gap-3 border-t bg-surface-muted/50 px-5 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6">
              <p className="text-xs text-muted">
                Sıradaki adım: <span className="font-semibold text-fg">{primaryNext ? transitionAction[primaryNext] : '—'}</span>
                {isMine && <span className="ml-2 font-mono text-[10.5px] tracking-wider text-brand uppercase">· size atanmış</span>}
              </p>
              <div className="flex flex-wrap gap-2">
                {canAssign && (
                  <Button variant="secondary" size="sm" icon="user" onClick={() => setDialog({ kind: 'assign' })}>
                    {order.assignedTechnician ? 'Teknisyeni değiştir' : 'Teknisyen ata'}
                  </Button>
                )}
                <Button variant="secondary" size="sm" icon="swap" onClick={() => setDialog({ kind: 'status' })}>
                  Durumu değiştir
                </Button>
                {primaryNext && (
                  <Button size="sm" icon="chevronRight" onClick={() => setDialog({ kind: 'status', initial: primaryNext })}>
                    {transitionAction[primaryNext]}
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <div className="border-t bg-surface-muted/50 px-5 py-3 text-xs text-muted sm:px-6">
              Bu iş emri kapandı. Kayıtlar salt okunur.
            </div>
          )}
        </Card>

        <div className="mt-6 grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_360px]">
          {/* Fişin gövdesi */}
          <Card>
            <CardHeader index="01" title="Müşteri" action={<Link to={`/customers/${order.customerId}`} className="text-xs font-medium text-brand hover:underline">Müşteri kartı</Link>} />
            <dl className="divide-y divide-dashed px-5">
              <Row label="Ad soyad">{order.customerFullName}</Row>
              <Row label="Telefon" mono>
                <a href={`tel:${order.customerPhoneNumber.replaceAll(' ', '')}`} className="hover:text-brand hover:underline">
                  {order.customerPhoneNumber}
                </a>
              </Row>
            </dl>

            <CardHeader className="mt-2 border-t border-t-border-strong" index="02" title="Cihaz" />
            <dl className="divide-y divide-dashed px-5">
              <Row label="Tür">{order.deviceType}</Row>
              <Row label="Marka / model">
                {order.brand} {order.model}
              </Row>
              <Row label="Seri no" mono>
                {order.serialNumber}
              </Row>
            </dl>

            <CardHeader className="mt-2 border-t border-t-border-strong" index="03" title="Arıza bildirimi" />
            <blockquote className="mx-5 my-4 border-l-[3px] border-brand pl-4 text-[15px] leading-relaxed whitespace-pre-line">
              {order.customerComplaint}
            </blockquote>

            <CardHeader className="mt-2 border-t border-t-border-strong" index="04" title="Teslim alma tutanağı" />
            <dl className="divide-y divide-dashed px-5">
              <Row label="Fiziksel durum">
                <span className="whitespace-pre-line">{order.physicalCondition}</span>
              </Row>
              <Row label="Aksesuarlar">
                {accessories.length > 0 ? (
                  <ul className="flex flex-wrap gap-1.5">
                    {accessories.map((item) => (
                      <li key={item} className="inline-flex items-center gap-1.5 rounded-[3px] border border-border-strong px-2 py-0.5 text-[13px]">
                        <Icon name="check" className="size-3.5 text-emerald-600" />
                        {item}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <span className="text-muted">Aksesuar alınmadı</span>
                )}
              </Row>
            </dl>

            <CardHeader
              className="mt-2 border-t border-t-border-strong"
              index="05"
              title="Teşhis ve teklif"
              action={
                canDiagnose &&
                !isClosed && (
                  <Button variant="secondary" size="sm" icon={order.diagnosis ? 'pencil' : 'plus'} onClick={() => setDialog({ kind: 'diagnosis' })}>
                    {order.diagnosis ? 'Düzenle' : 'Teşhis gir'}
                  </Button>
                )
              }
            />
            {order.diagnosis ? (
              <div className="px-5 py-4">
                <p className="text-[15px] leading-relaxed whitespace-pre-line">{order.diagnosis}</p>
                <div className="mt-4 grid gap-3 sm:grid-cols-3">
                  <div className="rounded-[5px] border border-dashed border-border-strong px-3 py-2.5">
                    <p className="font-mono text-[10.5px] tracking-[0.12em] text-subtle uppercase">Tahmini maliyet</p>
                    <p className="mt-0.5 font-condensed text-xl font-semibold">{order.estimatedCost != null ? formatMoney(order.estimatedCost) : '—'}</p>
                  </div>
                  <div className="rounded-[5px] border border-dashed border-border-strong px-3 py-2.5">
                    <p className="font-mono text-[10.5px] tracking-[0.12em] text-subtle uppercase">Tahmini bitiş</p>
                    <p className="mt-0.5 font-condensed text-xl font-semibold">{order.expectedCompletionAt ? formatDate(order.expectedCompletionAt) : '—'}</p>
                  </div>
                  <div className="rounded-[5px] border border-dashed border-border-strong px-3 py-2.5">
                    <p className="font-mono text-[10.5px] tracking-[0.12em] text-subtle uppercase">Müşteri onayı</p>
                    <span
                      className={`mt-1.5 inline-flex rounded-[3px] border px-1.5 py-px font-mono text-[10.5px] font-semibold tracking-wider uppercase ${approvalMeta[order.approvalDecision ?? 'NotRequested'].tone}`}
                    >
                      {approvalMeta[order.approvalDecision ?? 'NotRequested'].label}
                    </span>
                  </div>
                </div>
                {order.approvalDecision === 'Pending' && canRecordApproval && (
                  <div className="mt-4 flex flex-col gap-3 border-l-[3px] border-amber-500 bg-amber-500/10 px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm">Müşteriye teklif iletildi mi? Yanıtını kaydedin.</p>
                    <Button size="sm" variant="ink" onClick={() => setDialog({ kind: 'approval' })}>
                      Müşteri kararını kaydet
                    </Button>
                  </div>
                )}
              </div>
            ) : (
              <p className="px-5 py-5 text-sm text-muted">
                {diagnosisFeatureReady ? (
                  <>
                    Henüz teşhis girilmedi.{' '}
                    {canDiagnose && !isClosed ? 'Teknisyen inceledikten sonra arıza ve tahmini maliyeti buraya yazar.' : ''}
                  </>
                ) : (
                  <>
                    <span className="mr-2 inline-flex rounded-[3px] border border-border-strong px-1.5 py-px font-mono text-[10.5px] font-semibold tracking-wider text-subtle uppercase">
                      Yakında
                    </span>
                    Teşhis, fiyat teklifi ve müşteri onayı bir sonraki sürümde eklenecek.
                  </>
                )}
              </p>
            )}

            {delivered && (
              <>
                <CardHeader className="mt-2 border-t border-t-border-strong" index="06" title="Teslimat" />
                <dl className="divide-y divide-dashed px-5">
                  <Row label="Teslim tarihi" mono>
                    {formatStamp(delivered.changedAt)}
                  </Row>
                  <Row label="Teslim eden">{personName(delivered.changedByFullName)}</Row>
                  {delivered.note && <Row label="Not">{delivered.note}</Row>}
                </dl>
              </>
            )}

            {/* İmza alanları: basılı fişteki gibi */}
            <div className="mt-2 grid gap-6 border-t border-dashed px-5 pt-5 pb-6 sm:grid-cols-2">
              <div>
                <p className="font-mono text-[10.5px] tracking-[0.14em] text-subtle uppercase">Teslim alan</p>
                <p className="mt-6 border-b border-border-strong pb-1 text-sm font-medium">{personName(order.createdByFullName)}</p>
                <p className="mt-1 font-mono text-[11px] text-subtle">{formatStamp(order.receivedAt)}</p>
              </div>
              <div>
                <p className="font-mono text-[10.5px] tracking-[0.14em] text-subtle uppercase">Müşteri imzası</p>
                <p className="mt-6 border-b border-border-strong pb-1 text-sm text-transparent select-none">—</p>
                <p className="mt-1 font-mono text-[11px] text-subtle">{order.customerFullName}</p>
              </div>
            </div>
          </Card>

          <div className="space-y-6">
            {/* Atama */}
            <Card>
              <CardHeader
                title="Teknisyen"
                action={
                  canAssign &&
                  !isClosed && (
                    <button type="button" onClick={() => setDialog({ kind: 'assign' })} className="text-xs font-medium text-brand hover:underline">
                      {order.assignedTechnician ? 'Değiştir' : 'Ata'}
                    </button>
                  )
                }
              />
              <div className="px-5 py-4">
                {order.assignedTechnician ? (
                  <div className="flex items-center gap-3">
                    <span className="flex size-10 items-center justify-center rounded-[3px] border border-fg bg-fg font-mono text-xs font-semibold text-canvas">
                      {initials(order.assignedTechnician.fullName)}
                    </span>
                    <div>
                      <p className="text-sm font-semibold">{order.assignedTechnician.fullName}</p>
                      <p className="font-mono text-[11px] text-subtle">{formatStamp(order.assignedTechnician.assignedAt)} itibarıyla</p>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center gap-3">
                    <span className="flex size-10 items-center justify-center rounded-[3px] border border-dashed border-border-strong text-subtle">
                      <Icon name="wrench" className="size-4" />
                    </span>
                    <div>
                      <p className="text-sm font-medium">Teknisyen atanmadı</p>
                      <p className="text-xs text-muted">{canAssign ? 'Cihazı bir teknisyenin tezgâhına gönderin.' : 'Yönetici veya resepsiyon atama yapacak.'}</p>
                    </div>
                  </div>
                )}
                {(order.assignments?.length ?? 0) > 1 && (
                  <ol className="mt-4 space-y-1.5 border-t border-dashed pt-3">
                    <li className="font-mono text-[10.5px] tracking-[0.12em] text-subtle uppercase">Atama geçmişi</li>
                    {[...(order.assignments ?? [])].reverse().map((a) => (
                      <li key={a.assignedAt} className="flex items-baseline justify-between gap-2 text-[13px]">
                        <span className={a.unassignedAt ? 'text-muted line-through decoration-subtle' : 'font-medium'}>{a.technicianFullName}</span>
                        <span className="font-mono text-[11px] text-subtle">{formatStamp(a.assignedAt)}</span>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </Card>

            {/* Servis defteri: durum geçmişi */}
            <Card>
              <CardHeader title="Servis defteri" description={`${log.length} hareket`} />
              <ol className="px-5 py-2">
                {log.map((entry, index) => (
                  <li key={`${entry.changedAt}-${entry.newStatus}`} className="grid grid-cols-[auto_1fr] gap-x-3 border-b border-dashed py-3 last:border-b-0">
                    <span className={`mt-1.5 size-2 rounded-[2px] ${statusMeta[entry.newStatus].dot} ${index === 0 ? '' : 'opacity-60'}`} />
                    <div className="min-w-0">
                      <div className="flex items-baseline justify-between gap-2">
                        <span className="text-sm font-semibold">{statusMeta[entry.newStatus].label}</span>
                        <time dateTime={entry.changedAt} className="shrink-0 font-mono text-[11px] text-subtle">
                          {formatStamp(entry.changedAt)}
                        </time>
                      </div>
                      {entry.note && <p className="mt-0.5 text-[13px] leading-snug text-muted">{entry.note}</p>}
                      <p className="mt-1 font-mono text-[11px] text-subtle">— {personName(entry.changedByFullName)}</p>
                    </div>
                  </li>
                ))}
              </ol>
            </Card>
          </div>
        </div>
      </div>

      <ChangeStatusModal
        open={dialog?.kind === 'status'}
        order={order}
        initialStatus={dialog?.kind === 'status' ? dialog.initial : undefined}
        onClose={() => setDialog(null)}
        onChanged={(next) => {
          setStamped(true)
          updated(next, `Durum: ${statusMeta[next.status].label}`)
        }}
      />
      <AssignTechnicianModal
        open={dialog?.kind === 'assign'}
        order={order}
        onClose={() => setDialog(null)}
        onAssigned={(next) => updated(next, `${next.assignedTechnician?.fullName ?? 'Teknisyen'} atandı.`)}
      />
      <DiagnosisModal open={dialog?.kind === 'diagnosis'} order={order} onClose={() => setDialog(null)} onSaved={(next) => updated(next, 'Teşhis ve teklif kaydedildi.')} />
      <ApprovalModal
        open={dialog?.kind === 'approval'}
        order={order}
        onClose={() => setDialog(null)}
        onSaved={(next) => updated(next, next.approvalDecision === 'Approved' ? 'Müşteri onayı kaydedildi.' : 'Müşteri reddi kaydedildi.')}
      />
    </>
  )
}
