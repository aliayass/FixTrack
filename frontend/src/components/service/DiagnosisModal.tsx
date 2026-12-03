import { useState, type FormEvent } from 'react'
import type { ServiceOrderResponse } from '../../types'
import { updateDiagnosis } from '../../api/serviceOrders'
import { errorMessage, fieldErrors } from '../../api/errors'
import { Button } from '../ui/Button'
import { ErrorAlert } from '../ui/EmptyState'
import { Field, Input, Textarea } from '../ui/Field'
import { Modal } from '../ui/Modal'

interface DiagnosisModalProps {
  open: boolean
  order: ServiceOrderResponse
  onClose: () => void
  onSaved: (order: ServiceOrderResponse) => void
}

export function DiagnosisModal(props: DiagnosisModalProps) {
  return (
    <Modal open={props.open} title="Teşhis ve fiyat teklifi" description="Teknisyenin tespit ettiği arıza ve müşteriye iletilecek tahmini maliyet." onClose={props.onClose}>
      {props.open && <DiagnosisForm {...props} />}
    </Modal>
  )
}

function DiagnosisForm({ order, onClose, onSaved }: DiagnosisModalProps) {
  const [diagnosis, setDiagnosis] = useState(order.diagnosis ?? '')
  const [cost, setCost] = useState(order.estimatedCost?.toString() ?? '')
  const [expected, setExpected] = useState(order.expectedCompletionAt?.slice(0, 10) ?? '')
  const [approvalRequired, setApprovalRequired] = useState(order.approvalDecision !== 'NotRequired')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const decided = order.approvalDecision === 'Approved' || order.approvalDecision === 'Rejected'

  async function submit(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setErrors({})
    setFormError(null)
    try {
      const updated = await updateDiagnosis(order.serviceOrderId, {
        diagnosis,
        estimatedCost: cost.trim() ? Number(cost.replace(',', '.')) : null,
        expectedCompletionAt: expected ? new Date(`${expected}T17:00:00`).toISOString() : null,
        approvalRequired,
      })
      onSaved(updated)
    } catch (err) {
      const byField = fieldErrors(err)
      setErrors(byField)
      if (!Object.keys(byField).length) setFormError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      {formError && <ErrorAlert message={formError} />}
      <Field id="diagnosis" label="Arıza tespiti" required error={errors.diagnosis} counter={{ length: diagnosis.length, max: 2000 }}>
        <Textarea
          id="diagnosis"
          value={diagnosis}
          onChange={(e) => setDiagnosis(e.target.value)}
          maxLength={2000}
          rows={4}
          placeholder="Ölçümler, arızalı parça, yapılacak işlem…"
          invalid={!!errors.diagnosis}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="estimatedCost" label="Tahmini maliyet" error={errors.estimatedCost} hint="KDV dahil, parça + işçilik">
          <div className="relative">
            <Input
              id="estimatedCost"
              inputMode="decimal"
              value={cost}
              onChange={(e) => setCost(e.target.value.replace(/[^\d.,]/g, ''))}
              placeholder="0"
              className="pr-9 font-mono"
              invalid={!!errors.estimatedCost}
            />
            <span className="pointer-events-none absolute top-1/2 right-3 -translate-y-1/2 font-mono text-sm text-subtle">₺</span>
          </div>
        </Field>
        <Field id="expected" label="Tahmini bitiş" hint="Müşteriye verilecek söz">
          <Input id="expected" type="date" value={expected} onChange={(e) => setExpected(e.target.value)} className="font-mono" />
        </Field>
      </div>
      <label className={`flex items-start gap-3 rounded-[5px] border border-border-strong p-3 ${decided ? 'opacity-60' : ''}`}>
        <input
          type="checkbox"
          className="mt-0.5 size-4 accent-[var(--brand)]"
          checked={approvalRequired}
          disabled={decided}
          onChange={(e) => setApprovalRequired(e.target.checked)}
        />
        <span className="text-sm">
          <span className="font-semibold">Müşteri onayı gerekli</span>
          <span className="block text-xs text-muted">
            {decided
              ? 'Müşteri kararı zaten kaydedildi.'
              : 'İşaretliyse teklif müşteriye iletilir ve yanıtı beklenir. Garanti / ücretsiz işlerde kaldırın.'}
          </span>
        </span>
      </label>
      <div className="-mx-5 -mb-5 flex justify-end gap-2 border-t bg-surface-muted/50 px-5 py-3.5 sm:rounded-b-md">
        <Button variant="secondary" onClick={onClose} disabled={saving}>
          Vazgeç
        </Button>
        <Button type="submit" loading={saving} icon="check">
          Kaydet
        </Button>
      </div>
    </form>
  )
}
