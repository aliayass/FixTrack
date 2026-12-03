import { useState } from 'react'
import type { ServiceOrderResponse } from '../../types'
import { recordApproval } from '../../api/serviceOrders'
import { errorMessage } from '../../api/errors'
import { formatMoney } from '../../lib/format'
import { Button } from '../ui/Button'
import { ErrorAlert } from '../ui/EmptyState'
import { Field, Textarea } from '../ui/Field'
import { Modal } from '../ui/Modal'

interface ApprovalModalProps {
  open: boolean
  order: ServiceOrderResponse
  onClose: () => void
  onSaved: (order: ServiceOrderResponse) => void
}

export function ApprovalModal(props: ApprovalModalProps) {
  return (
    <Modal open={props.open} title="Müşteri kararını kaydet" description="Telefonla veya tezgâhta alınan yanıt." onClose={props.onClose} size="sm">
      {props.open && <ApprovalForm {...props} />}
    </Modal>
  )
}

function ApprovalForm({ order, onClose, onSaved }: ApprovalModalProps) {
  const [decision, setDecision] = useState<'Approved' | 'Rejected' | null>(null)
  const [note, setNote] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function submit() {
    if (!decision) return
    setSaving(true)
    setError(null)
    try {
      onSaved(await recordApproval(order.serviceOrderId, { decision, note: note.trim() || null }))
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-4">
      {error && <ErrorAlert message={error} />}
      <div className="rounded-[5px] border border-dashed border-border-strong p-3.5">
        <p className="font-mono text-[10.5px] tracking-[0.14em] text-subtle uppercase">Teklif</p>
        <p className="mt-1 font-condensed text-2xl font-semibold">{order.estimatedCost != null ? formatMoney(order.estimatedCost) : '—'}</p>
        {order.diagnosis && <p className="mt-1 text-sm text-muted">{order.diagnosis}</p>}
      </div>
      <div className="grid grid-cols-2 gap-2" role="radiogroup" aria-label="Müşteri kararı">
        {(
          [
            ['Approved', 'Onayladı', 'border-emerald-600 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'],
            ['Rejected', 'Reddetti', 'border-danger bg-danger-soft text-danger'],
          ] as const
        ).map(([value, label, activeClass]) => (
          <button
            key={value}
            type="button"
            role="radio"
            aria-checked={decision === value}
            onClick={() => setDecision(value)}
            className={`rounded-[5px] border-2 px-3 py-3 font-mono text-sm font-semibold tracking-wider uppercase transition-colors ${
              decision === value ? activeClass : 'border-border-strong text-muted hover:text-fg'
            }`}
          >
            {label}
          </button>
        ))}
      </div>
      <Field id="approval-note" label="Not" hint="Ör. kiminle görüşüldü, ek talep.">
        <Textarea id="approval-note" value={note} onChange={(e) => setNote(e.target.value)} rows={2} maxLength={500} />
      </Field>
      <p className="text-xs text-muted">
        Karar iş emrine kaydedilir. Ardından {decision === 'Rejected' ? 'cihazı iade için iptal edebilir' : 'onarıma başlatabilir'}siniz.
      </p>
      <div className="-mx-5 -mb-5 flex justify-end gap-2 border-t bg-surface-muted/50 px-5 py-3.5 sm:rounded-b-md">
        <Button variant="secondary" onClick={onClose} disabled={saving}>
          Vazgeç
        </Button>
        <Button onClick={submit} loading={saving} disabled={!decision}>
          Kararı kaydet
        </Button>
      </div>
    </div>
  )
}
