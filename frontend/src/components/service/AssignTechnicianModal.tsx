import { useState } from 'react'
import type { ServiceOrderResponse } from '../../types'
import { assignTechnician, listServiceOrders } from '../../api/serviceOrders'
import { listTechnicians } from '../../api/staff'
import { errorMessage } from '../../api/errors'
import { useAsync } from '../../hooks/useAsync'
import { openStatuses } from '../../lib/status'
import { initials } from '../../lib/format'
import { Button } from '../ui/Button'
import { ErrorAlert } from '../ui/EmptyState'
import { Modal } from '../ui/Modal'
import { PageLoader } from '../ui/Spinner'

interface AssignTechnicianModalProps {
  open: boolean
  order: ServiceOrderResponse
  onClose: () => void
  onAssigned: (order: ServiceOrderResponse) => void
}

export function AssignTechnicianModal(props: AssignTechnicianModalProps) {
  return (
    <Modal
      open={props.open}
      title={props.order.assignedTechnician ? 'Teknisyeni değiştir' : 'Teknisyen ata'}
      description="Bir servis kaydında aynı anda tek aktif teknisyen olur."
      onClose={props.onClose}
    >
      {props.open && <AssignForm {...props} />}
    </Modal>
  )
}

function AssignForm({ order, onClose, onAssigned }: AssignTechnicianModalProps) {
  const current = order.assignedTechnician?.technicianId ?? null
  const [selected, setSelected] = useState<string | null>(current)
  const [error, setError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  // İş yükünü göstermek için açık servisler teknisyene göre sayılır.
  const { data, loading } = useAsync(() => Promise.all([listTechnicians(), listServiceOrders()]), [])

  async function submit() {
    if (!selected) return
    setSaving(true)
    setError(null)
    try {
      onAssigned(await assignTechnician(order.serviceOrderId, { technicianId: selected }))
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setSaving(false)
    }
  }

  if (loading || !data) return <PageLoader />
  const [technicians, orders] = data
  const load = (id: string) =>
    orders.filter((o) => o.assignedTechnician?.technicianId === id && (openStatuses.includes(o.status) || o.status === 'ReadyForPickup')).length

  return (
    <div className="space-y-4">
      {error && <ErrorAlert message={error} />}
      <div className="divide-y divide-dashed rounded-[5px] border border-border-strong" role="radiogroup" aria-label="Teknisyen">
        {technicians.map((tech) => {
          const active = selected === tech.userId
          const jobs = load(tech.userId)
          return (
            <button
              key={tech.userId}
              type="button"
              role="radio"
              aria-checked={active}
              onClick={() => setSelected(tech.userId)}
              className={`flex w-full items-center gap-3 px-3.5 py-3 text-left transition-colors ${active ? 'bg-brand-soft/60' : 'hover:bg-surface-muted/70'}`}
            >
              <span
                className={`flex size-9 shrink-0 items-center justify-center rounded-[3px] border font-mono text-[11px] font-semibold ${active ? 'border-brand bg-brand text-brand-fg' : 'border-border-strong bg-surface-muted text-muted'}`}
              >
                {initials(tech.fullName)}
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-2 text-sm font-semibold">
                  {tech.fullName}
                  {tech.userId === current && (
                    <span className="font-mono text-[10px] font-medium tracking-wider text-brand uppercase">şu an atanmış</span>
                  )}
                </span>
                <span className="block text-xs text-muted">{tech.email}</span>
              </span>
              {/* İş yükü göstergesi: her açık iş bir çentik */}
              <span className="flex flex-col items-end gap-1">
                <span className="flex gap-0.5" aria-hidden="true">
                  {Array.from({ length: 6 }, (_, i) => (
                    <span key={i} className={`h-3 w-1.5 rounded-[1px] ${i < jobs ? (jobs >= 5 ? 'bg-danger' : 'bg-fg/70') : 'bg-border'}`} />
                  ))}
                </span>
                <span className="font-mono text-[10.5px] text-subtle">{jobs} açık iş</span>
              </span>
            </button>
          )
        })}
      </div>
      {current && selected && selected !== current && (
        <p className="text-xs text-muted">Önceki atama kapatılır ve atama geçmişinde saklanır.</p>
      )}
      <div className="-mx-5 -mb-5 flex justify-end gap-2 border-t bg-surface-muted/50 px-5 py-3.5 sm:rounded-b-md">
        <Button variant="secondary" onClick={onClose} disabled={saving}>
          Vazgeç
        </Button>
        <Button onClick={submit} loading={saving} disabled={!selected || selected === current} icon="user">
          Ata
        </Button>
      </div>
    </div>
  )
}
