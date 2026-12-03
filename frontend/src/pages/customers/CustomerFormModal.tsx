import { useState, type FormEvent } from 'react'
import type { CustomerResponse } from '../../types'
import { createCustomer, updateCustomer } from '../../api/customers'
import { errorMessage, fieldErrors } from '../../api/errors'
import { customerLimits } from '../../api/validation'
import { Button } from '../../components/ui/Button'
import { ErrorAlert } from '../../components/ui/EmptyState'
import { Field, Input } from '../../components/ui/Field'
import { Modal } from '../../components/ui/Modal'

interface CustomerFormModalProps {
  open: boolean
  // Düzenlenecek müşteri; yoksa yeni kayıt formu açılır.
  customer?: CustomerResponse | null
  onClose: () => void
  onSaved: (customer: CustomerResponse) => void
}

export function CustomerFormModal({ open, customer, onClose, onSaved }: CustomerFormModalProps) {
  // Modal her açıldığında form sıfırlansın diye içerik ayrı bileşende ve key ile yeniden oluşturuluyor.
  return (
    <Modal
      open={open}
      title={customer ? 'Müşteriyi düzenle' : 'Yeni müşteri'}
      description={customer ? customer.fullName : 'Servise cihaz getiren kişinin iletişim bilgileri.'}
      onClose={onClose}
    >
      <CustomerForm key={customer?.customerId ?? 'new'} customer={customer} onCancel={onClose} onSaved={onSaved} />
    </Modal>
  )
}

function CustomerForm({
  customer,
  onCancel,
  onSaved,
}: {
  customer?: CustomerResponse | null
  onCancel: () => void
  onSaved: (customer: CustomerResponse) => void
}) {
  const [fullName, setFullName] = useState(customer?.fullName ?? '')
  const [phoneNumber, setPhoneNumber] = useState(customer?.phoneNumber ?? '')
  const [email, setEmail] = useState(customer?.email ?? '')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setErrors({})
    setFormError(null)
    const request = { fullName, phoneNumber, email: email.trim() || null }
    try {
      const saved = customer ? await updateCustomer(customer.customerId, request) : await createCustomer(request)
      onSaved(saved)
    } catch (error) {
      const byField = fieldErrors(error)
      setErrors(byField)
      if (Object.keys(byField).length === 0) setFormError(errorMessage(error))
    } finally {
      setSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-4">
      {formError && <ErrorAlert message={formError} />}
      <Field id="fullName" label="Ad soyad" required error={errors.fullName}>
        <Input
          id="fullName"
          value={fullName}
          onChange={(e) => setFullName(e.target.value)}
          maxLength={customerLimits.fullName}
          placeholder="Örn. Ahmet Yıldız"
          autoComplete="off"
          invalid={!!errors.fullName}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field id="phoneNumber" label="Telefon" required error={errors.phoneNumber}>
          <Input
            id="phoneNumber"
            type="tel"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            maxLength={customerLimits.phoneNumber}
            placeholder="05xx xxx xx xx"
            invalid={!!errors.phoneNumber}
          />
        </Field>
        <Field id="email" label="E-posta" error={errors.email} hint="İsteğe bağlı">
          <Input
            id="email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            maxLength={customerLimits.email}
            placeholder="ornek@mail.com"
            invalid={!!errors.email}
          />
        </Field>
      </div>
      <div className="-mx-5 -mb-5 flex justify-end gap-2 border-t bg-surface-muted/50 px-5 py-3.5 sm:rounded-b-2xl">
        <Button variant="secondary" onClick={onCancel} disabled={saving}>
          Vazgeç
        </Button>
        <Button type="submit" loading={saving}>
          {customer ? 'Değişiklikleri kaydet' : 'Müşteriyi ekle'}
        </Button>
      </div>
    </form>
  )
}
