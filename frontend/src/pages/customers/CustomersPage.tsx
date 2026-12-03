import { useState } from 'react'
import { Link } from 'react-router-dom'
import type { CustomerResponse } from '../../types'
import { deleteCustomer, listCustomers } from '../../api/customers'
import { errorMessage } from '../../api/errors'
import { useAuth } from '../../auth/AuthContext'
import { useAsync } from '../../hooks/useAsync'
import { formatDate, initials, trSearch } from '../../lib/format'
import { Button } from '../../components/ui/Button'
import { Card, PageHeader } from '../../components/ui/Card'
import { ConfirmDialog } from '../../components/ui/ConfirmDialog'
import { EmptyState, ErrorAlert } from '../../components/ui/EmptyState'
import { Icon } from '../../components/ui/Icon'
import { PageLoader } from '../../components/ui/Spinner'
import { useToast } from '../../components/ui/toastContext'
import { SearchInput } from '../../components/ui/SearchInput'
import { CustomerFormModal } from './CustomerFormModal'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'

export function CustomersPage() {
  useDocumentTitle('Müşteriler')
  const { hasRole } = useAuth()
  const toast = useToast()
  const { data: customers, loading, error, reload } = useAsync(listCustomers, [])
  const [query, setQuery] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<CustomerResponse | null>(null)
  const [deleting, setDeleting] = useState<CustomerResponse | null>(null)
  const [deleteError, setDeleteError] = useState<string | null>(null)
  const [deleteBusy, setDeleteBusy] = useState(false)

  // Backend kuralları: POST/PUT → Admin, Receptionist; DELETE → Admin
  const canEdit = hasRole('Admin', 'Receptionist')
  const canDelete = hasRole('Admin')

  const filtered = (customers ?? []).filter((c) => {
    const q = trSearch(query.trim())
    if (!q) return true
    return [c.fullName, c.phoneNumber, c.email ?? ''].some((v) => trSearch(v).includes(q))
  })

  function openCreate() {
    setEditing(null)
    setFormOpen(true)
  }

  function openEdit(customer: CustomerResponse) {
    setEditing(customer)
    setFormOpen(true)
  }

  async function confirmDelete() {
    if (!deleting) return
    setDeleteBusy(true)
    setDeleteError(null)
    try {
      await deleteCustomer(deleting.customerId)
      toast.show(`${deleting.fullName} silindi.`)
      setDeleting(null)
      reload()
    } catch (err) {
      setDeleteError(errorMessage(err))
    } finally {
      setDeleteBusy(false)
    }
  }

  return (
    <>
      <PageHeader
        eyebrow="Kartoteks"
        title="Müşteriler"
        description={customers ? `${customers.length} kayıtlı müşteri` : 'Servise cihaz getiren müşteriler'}
        actions={
          canEdit && (
            <Button icon="userPlus" onClick={openCreate}>
              Yeni müşteri
            </Button>
          )
        }
      />

      {error && <ErrorAlert message={error} onRetry={reload} />}

      <Card>
        <div className="border-b border-dashed p-4">
          <SearchInput value={query} onChange={setQuery} placeholder="Ad, telefon veya e-posta ara" />
        </div>

        {loading && !customers ? (
          <PageLoader />
        ) : error && !customers ? null : filtered.length === 0 ? (
          <EmptyState
            icon="users"
            title={query ? 'Sonuç bulunamadı' : 'Henüz müşteri yok'}
            description={query ? `"${query}" ile eşleşen müşteri yok.` : 'İlk müşteriyi ekleyerek başlayın.'}
            action={
              !query &&
              canEdit && (
                <Button icon="userPlus" onClick={openCreate}>
                  Yeni müşteri
                </Button>
              )
            }
          />
        ) : (
          <>
            {/* Masaüstü tablo */}
            <div className="hidden overflow-x-auto lg:block">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b text-left font-mono text-[10.5px] tracking-[0.12em] text-subtle uppercase">
                    <th className="px-4 py-3 font-medium">Müşteri</th>
                    <th className="px-4 py-3 font-medium">Telefon</th>
                    <th className="px-4 py-3 font-medium">Kayıt tarihi</th>
                    <th className="px-4 py-3" />
                  </tr>
                </thead>
                <tbody className="divide-y divide-dashed">
                  {filtered.map((customer) => (
                    <tr key={customer.customerId} className="group hover:bg-surface-muted/60">
                      <td className="px-4 py-3">
                        <div className="flex items-center gap-3">
                          <span className="flex size-8 shrink-0 items-center justify-center rounded-[3px] border border-border-strong bg-surface-muted font-mono text-[11px] font-semibold text-muted">
                            {initials(customer.fullName)}
                          </span>
                          <div className="min-w-0">
                            <Link to={`/customers/${customer.customerId}`} className="block font-medium whitespace-nowrap hover:text-brand hover:underline">{customer.fullName}</Link>
                            <p className="truncate text-xs text-muted">{customer.email ?? 'E-posta yok'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-3 font-mono text-[13px] whitespace-nowrap">{customer.phoneNumber}</td>
                      <td className="px-4 py-3 font-mono text-xs whitespace-nowrap text-muted">{formatDate(customer.createdAt)}</td>
                      <td className="px-4 py-3">
                        <RowActions
                          customer={customer}
                          canEdit={canEdit}
                          canDelete={canDelete}
                          onEdit={openEdit}
                          onDelete={setDeleting}
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobil kartlar */}
            <ul className="divide-y divide-dashed lg:hidden">
              {filtered.map((customer) => (
                <li key={customer.customerId} className="flex items-start gap-3 p-4">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-[3px] border border-border-strong bg-surface-muted font-mono text-[11px] font-semibold text-muted">
                    {initials(customer.fullName)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <Link to={`/customers/${customer.customerId}`} className="font-medium hover:text-brand">{customer.fullName}</Link>
                    <p className="mt-0.5 flex items-center gap-1.5 text-sm text-muted">
                      <Icon name="phone" className="size-3.5" />
                      {customer.phoneNumber}
                    </p>
                    {customer.email && (
                      <p className="mt-0.5 flex items-center gap-1.5 truncate text-sm text-muted">
                        <Icon name="mail" className="size-3.5" />
                        {customer.email}
                      </p>
                    )}
                  </div>
                  <RowActions
                    customer={customer}
                    canEdit={canEdit}
                    canDelete={canDelete}
                    onEdit={openEdit}
                    onDelete={setDeleting}
                  />
                </li>
              ))}
            </ul>
          </>
        )}
      </Card>

      <CustomerFormModal
        open={formOpen}
        customer={editing}
        onClose={() => setFormOpen(false)}
        onSaved={(saved) => {
          setFormOpen(false)
          toast.show(editing ? 'Müşteri bilgileri güncellendi.' : `${saved.fullName} eklendi.`)
          reload()
        }}
      />

      <ConfirmDialog
        open={!!deleting}
        title="Müşteriyi sil"
        message={`${deleting?.fullName ?? ''} kalıcı olarak silinecek. Bu işlem geri alınamaz.`}
        confirmLabel="Sil"
        loading={deleteBusy}
        error={deleteError}
        onConfirm={confirmDelete}
        onClose={() => {
          setDeleting(null)
          setDeleteError(null)
        }}
      />
    </>
  )
}

function RowActions({
  customer,
  canEdit,
  canDelete,
  onEdit,
  onDelete,
}: {
  customer: CustomerResponse
  canEdit: boolean
  canDelete: boolean
  onEdit: (c: CustomerResponse) => void
  onDelete: (c: CustomerResponse) => void
}) {
  return (
    <div className="flex items-center justify-end gap-1">
      {canEdit && (
        <Link
          to={`/service-orders/new?customerId=${customer.customerId}`}
          className="hidden rounded-[5px] px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-brand hover:bg-brand-soft xl:inline-flex"
        >
          Cihaz kabul
        </Link>
      )}
      {canEdit && (
        <button
          type="button"
          onClick={() => onEdit(customer)}
          className="rounded-[5px] p-2 text-subtle hover:bg-surface-muted hover:text-fg"
          aria-label={`${customer.fullName} düzenle`}
          title="Düzenle"
        >
          <Icon name="pencil" className="size-4" />
        </button>
      )}
      {canDelete && (
        <button
          type="button"
          onClick={() => onDelete(customer)}
          className="rounded-[5px] p-2 text-subtle hover:bg-danger-soft hover:text-danger"
          aria-label={`${customer.fullName} sil`}
          title="Sil"
        >
          <Icon name="trash" className="size-4" />
        </button>
      )}
    </div>
  )
}
