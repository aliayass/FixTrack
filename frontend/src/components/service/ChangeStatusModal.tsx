import { useState } from 'react'
import type { ServiceOrderResponse, ServiceStatus } from '../../types'
import { changeServiceStatus } from '../../api/serviceOrders'
import { errorMessage } from '../../api/errors'
import { allowedTransitions, statusMeta, transitionAction } from '../../lib/status'
import { Button } from '../ui/Button'
import { ErrorAlert } from '../ui/EmptyState'
import { Field, Textarea } from '../ui/Field'
import { Icon } from '../ui/Icon'
import { Modal } from '../ui/Modal'
import { StatusBadge } from '../ui/StatusBadge'

interface ChangeStatusModalProps {
  open: boolean
  order: ServiceOrderResponse
  initialStatus?: ServiceStatus
  onClose: () => void
  onChanged: (order: ServiceOrderResponse) => void
}

export function ChangeStatusModal(props: ChangeStatusModalProps) {
  return (
    <Modal open={props.open} title="Durumu değiştir" description={`${props.order.serviceNumber} · ${props.order.brand} ${props.order.model}`} onClose={props.onClose}>
      {/* key: her açılışta form sıfırlansın */}
      <ChangeStatusForm key={`${props.order.status}-${props.initialStatus ?? ''}-${props.open}`} {...props} />
    </Modal>
  )
}

function ChangeStatusForm({ order, initialStatus, onClose, onChanged }: ChangeStatusModalProps) {
  const options = allowedTransitions[order.status]
  const [selected, setSelected] = useState<ServiceStatus | null>(initialStatus ?? (options.length === 1 ? options[0] : null))
  const [note, setNote] = useState('')
  const [checks, setChecks] = useState({ accessories: false, tested: false })
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const accessories = order.receivedAccessories
  const needsNote = selected === 'Canceled'
  const deliveryReady = selected !== 'Delivered' || (checks.tested && (checks.accessories || !accessories))
  const canSubmit = !!selected && deliveryReady && (!needsNote || note.trim().length > 0)

  // Bilgilendirici uyarılar (iş kuralı değil; backend bunları zorlamıyor).
  const warning =
    selected === 'Repairing' && order.approvalDecision === 'Pending'
      ? 'Müşteri onayı henüz kaydedilmedi. Onay alınmadan onarıma başlanıyor.'
      : selected === 'WaitingForApproval' && !order.estimatedCost
        ? 'Kayıtta tahmini maliyet yok. Müşteriye iletmeden önce teklif girmeniz önerilir.'
        : selected === 'Repairing' && order.approvalDecision === 'Rejected'
          ? 'Müşteri teklifi reddetmişti.'
          : null

  async function submit() {
    if (!selected) return
    setSaving(true)
    setError(null)
    try {
      const updated = await changeServiceStatus(order.serviceOrderId, { newStatus: selected, note: note.trim() || null })
      onChanged(updated)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  if (options.length === 0) {
    return <p className="text-sm text-muted">Bu kayıt kapanmış; durum değiştirilemez.</p>
  }

  return (
    <div className="space-y-5">
      {error && <ErrorAlert message={error} />}

      <div>
        <p className="mb-2 flex items-center gap-2 text-[12px] font-semibold tracking-[0.06em] text-muted uppercase">
          Şu an <StatusBadge status={order.status} />
        </p>
        <div className="space-y-2" role="radiogroup" aria-label="Yeni durum">
          {options.map((status) => {
            const active = selected === status
            const danger = status === 'Canceled'
            return (
              <button
                key={status}
                type="button"
                role="radio"
                aria-checked={active}
                onClick={() => setSelected(status)}
                className={`flex w-full items-center gap-3 rounded-[5px] border px-3.5 py-3 text-left transition-colors ${
                  active
                    ? danger
                      ? 'border-danger bg-danger-soft'
                      : 'border-brand bg-brand-soft/60'
                    : 'border-border-strong hover:bg-surface-muted/70'
                }`}
              >
                <span
                  className={`flex size-[18px] shrink-0 items-center justify-center rounded-full border-2 ${active ? (danger ? 'border-danger' : 'border-brand') : 'border-border-strong'}`}
                >
                  {active && <span className={`size-2 rounded-full ${danger ? 'bg-danger' : 'bg-brand'}`} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className={`block text-sm font-semibold ${danger ? 'text-danger' : ''}`}>{transitionAction[status]}</span>
                  <span className="block text-xs text-muted">{statusMeta[status].description}</span>
                </span>
                <Icon name="chevronRight" className="size-4 text-subtle" />
                <StatusBadge status={status} />
              </button>
            )
          })}
        </div>
      </div>

      {warning && (
        <p className="flex items-start gap-2 border-l-[3px] border-amber-500 bg-amber-500/10 px-3 py-2 text-xs text-muted">
          <Icon name="alert" className="mt-px size-4 shrink-0 text-amber-600" />
          {warning}
        </p>
      )}

      {selected === 'Delivered' && (
        <fieldset className="rounded-[5px] border border-dashed border-border-strong p-3.5">
          <legend className="px-1 font-mono text-[10.5px] tracking-[0.14em] text-subtle uppercase">Teslim kontrol listesi</legend>
          <label className="flex items-start gap-2.5 py-1 text-sm">
            <input
              type="checkbox"
              className="mt-0.5 size-4 accent-[var(--brand)]"
              checked={checks.tested}
              onChange={(e) => setChecks((c) => ({ ...c, tested: e.target.checked }))}
            />
            Cihaz müşteriyle birlikte çalıştırılıp kontrol edildi
          </label>
          {accessories && (
            <label className="flex items-start gap-2.5 py-1 text-sm">
              <input
                type="checkbox"
                className="mt-0.5 size-4 accent-[var(--brand)]"
                checked={checks.accessories}
                onChange={(e) => setChecks((c) => ({ ...c, accessories: e.target.checked }))}
              />
              <span>
                Teslim alınan aksesuarlar iade edildi
                <span className="block text-xs text-muted">{accessories}</span>
              </span>
            </label>
          )}
        </fieldset>
      )}

      <Field
        id="status-note"
        label={needsNote ? 'İptal nedeni' : 'Servis defterine not'}
        required={needsNote}
        hint={needsNote ? 'Müşteriye ne söylendiği ve cihazın durumu.' : 'İsteğe bağlı. Ör. "Parça sipariş edildi."'}
        counter={{ length: note.length, max: 1000 }}
      >
        <Textarea id="status-note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} rows={3} />
      </Field>

      <div className="-mx-5 -mb-5 flex justify-end gap-2 border-t bg-surface-muted/50 px-5 py-3.5 sm:rounded-b-md">
        <Button variant="secondary" onClick={onClose} disabled={saving}>
          Vazgeç
        </Button>
        <Button variant={selected === 'Canceled' ? 'danger' : 'primary'} onClick={submit} loading={saving} disabled={!canSubmit}>
          {selected ? transitionAction[selected] : 'Durum seçin'}
        </Button>
      </div>
    </div>
  )
}
