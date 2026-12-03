import { useState } from 'react'
import type { StaffResponse } from '../../types'
import { listStaff } from '../../api/staff'
import { listServiceOrders } from '../../api/serviceOrders'
import { useAsync } from '../../hooks/useAsync'
import { openStatuses, roleLabels } from '../../lib/status'
import { formatDate, initials } from '../../lib/format'
import { Button } from '../../components/ui/Button'
import { Card, PageHeader } from '../../components/ui/Card'
import { ErrorAlert } from '../../components/ui/EmptyState'
import { Icon } from '../../components/ui/Icon'
import { PageLoader } from '../../components/ui/Spinner'
import { useToast } from '../../components/ui/toastContext'
import { StaffFormModal } from './StaffFormModal'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'

const roleTone = {
  Admin: 'border-fg text-fg',
  Receptionist: 'border-blue-600/70 text-blue-700 dark:border-blue-400/70 dark:text-blue-300',
  Technician: 'border-brand/80 text-brand',
} as const

// [GELECEK - MVP 1] Personel ve rol yönetimi (sadece Admin).
export function StaffPage() {
  useDocumentTitle('Personel')
  const toast = useToast()
  const { data, loading, error, reload } = useAsync(() => Promise.all([listStaff(), listServiceOrders()]), [])
  const [editing, setEditing] = useState<StaffResponse | null>(null)
  const [formOpen, setFormOpen] = useState(false)

  const openJobs = (userId: string) =>
    data?.[1].filter((o) => o.assignedTechnician?.technicianId === userId && (openStatuses.includes(o.status) || o.status === 'ReadyForPickup')).length ?? 0

  return (
    <>
      <PageHeader
        eyebrow="Yönetim"
        title="Personel"
        description="Sisteme giriş yapan çalışanlar ve rolleri."
        actions={
          <Button
            icon="userPlus"
            onClick={() => {
              setEditing(null)
              setFormOpen(true)
            }}
          >
            Yeni personel
          </Button>
        }
      />

      {loading && !data && <PageLoader />}
      {error && <ErrorAlert message={error} onRetry={reload} />}

      {data && (
        <Card>
          <ul className="divide-y divide-dashed">
            {data[0].map((member) => (
              <li key={member.userId} className={`flex flex-col gap-3 px-5 py-3.5 sm:flex-row sm:items-center ${member.isActive ? '' : 'opacity-55'}`}>
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <span className="flex size-10 shrink-0 items-center justify-center rounded-[3px] border border-border-strong bg-surface-muted font-mono text-[11px] font-semibold text-muted">
                    {initials(member.fullName)}
                  </span>
                  <span className="min-w-0">
                    <span className="flex items-center gap-2 text-sm font-semibold">
                      {member.fullName}
                      {!member.isActive && <span className="font-mono text-[10px] font-medium tracking-wider text-subtle uppercase">pasif</span>}
                    </span>
                    <span className="block truncate text-xs text-muted">{member.email}</span>
                  </span>
                </div>
                <div className="flex items-center gap-4 sm:justify-end">
                  {member.role === 'Technician' && member.isActive && (
                    <span className="font-mono text-[11px] text-subtle">{openJobs(member.userId)} açık iş</span>
                  )}
                  <span className="hidden font-mono text-[11px] text-subtle md:inline">{formatDate(member.createdAt)}</span>
                  <span
                    className={`inline-flex w-24 justify-center rounded-[3px] border px-1.5 py-px font-mono text-[10.5px] font-semibold tracking-wider uppercase ${roleTone[member.role]}`}
                  >
                    {roleLabels[member.role]}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setEditing(member)
                      setFormOpen(true)
                    }}
                    className="rounded-[5px] p-2 text-subtle hover:bg-surface-muted hover:text-fg"
                    aria-label={`${member.fullName} düzenle`}
                  >
                    <Icon name="pencil" className="size-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <StaffFormModal
        open={formOpen}
        member={editing}
        onClose={() => setFormOpen(false)}
        onSaved={(saved) => {
          setFormOpen(false)
          toast.show(editing ? `${saved.fullName} güncellendi.` : `${saved.fullName} için hesap açıldı.`)
          reload()
        }}
      />
    </>
  )
}
