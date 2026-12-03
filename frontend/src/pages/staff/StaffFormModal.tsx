import { useState, type FormEvent } from 'react'
import type { Role, StaffResponse } from '../../types'
import { createStaff, updateStaff } from '../../api/staff'
import { errorMessage, fieldErrors } from '../../api/errors'
import { roleLabels } from '../../lib/status'
import { Button } from '../../components/ui/Button'
import { ErrorAlert } from '../../components/ui/EmptyState'
import { Field, Input } from '../../components/ui/Field'
import { Modal } from '../../components/ui/Modal'

interface StaffFormModalProps {
  open: boolean
  member: StaffResponse | null
  onClose: () => void
  onSaved: (member: StaffResponse) => void
}

const roleDescriptions: Record<Role, string> = {
  Admin: 'Her şey: personel, atama, silme',
  Receptionist: 'Cihaz kabulü, müşteri, onay kaydı',
  Technician: 'Kendi tezgâhı, teşhis, durum',
}

export function StaffFormModal(props: StaffFormModalProps) {
  return (
    <Modal
      open={props.open}
      title={props.member ? 'Personeli düzenle' : 'Yeni personel'}
      description={props.member ? props.member.email : 'Hesap açılır; kişi ilk girişte şifresini değiştirir.'}
      onClose={props.onClose}
    >
      {props.open && <StaffForm {...props} />}
    </Modal>
  )
}

function StaffForm({ member, onClose, onSaved }: StaffFormModalProps) {
  const [fullName, setFullName] = useState(member?.fullName ?? '')
  const [email, setEmail] = useState(member?.email ?? '')
  const [role, setRole] = useState<Role>(member?.role ?? 'Technician')
  const [isActive, setIsActive] = useState(member?.isActive ?? true)
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  async function submit(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setErrors({})
    setFormError(null)
    try {
      const saved = member
        ? await updateStaff(member.userId, { fullName, role, isActive })
        : await createStaff({ fullName, email, role, temporaryPassword: password })
      onSaved(saved)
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
      <Field id="staff-name" label="Ad soyad" required error={errors.fullName}>
        <Input id="staff-name" value={fullName} onChange={(e) => setFullName(e.target.value)} invalid={!!errors.fullName} autoComplete="off" />
      </Field>
      {!member && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="staff-email" label="E-posta" required error={errors.email} hint="Giriş kullanıcı adı">
            <Input id="staff-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} invalid={!!errors.email} autoComplete="off" />
          </Field>
          <Field id="staff-password" label="Geçici şifre" required error={errors.temporaryPassword} hint="8+ karakter, büyük/küçük harf, rakam">
            <Input
              id="staff-password"
              type="text"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              invalid={!!errors.temporaryPassword}
              autoComplete="new-password"
              className="font-mono"
            />
          </Field>
        </div>
      )}
      <fieldset>
        <legend className="mb-1.5 text-[12px] font-semibold tracking-[0.06em] text-muted uppercase">Rol</legend>
        <div className="grid gap-2 sm:grid-cols-3">
          {(Object.keys(roleLabels) as Role[]).map((value) => (
            <label
              key={value}
              className={`cursor-pointer rounded-[5px] border px-3 py-2.5 transition-colors ${role === value ? 'border-brand bg-brand-soft/60' : 'border-border-strong hover:bg-surface-muted/70'}`}
            >
              <input type="radio" name="staff-role" value={value} checked={role === value} onChange={() => setRole(value)} className="sr-only" />
              <span className="block text-sm font-semibold">{roleLabels[value]}</span>
              <span className="block text-xs text-muted">{roleDescriptions[value]}</span>
            </label>
          ))}
        </div>
      </fieldset>
      {member && (
        <label className="flex items-start gap-3 rounded-[5px] border border-border-strong p-3">
          <input type="checkbox" className="mt-0.5 size-4 accent-[var(--brand)]" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
          <span className="text-sm">
            <span className="font-semibold">Hesap aktif</span>
            <span className="block text-xs text-muted">Pasif hesap giriş yapamaz; geçmiş kayıtlarda adı görünmeye devam eder.</span>
          </span>
        </label>
      )}
      <div className="-mx-5 -mb-5 flex justify-end gap-2 border-t bg-surface-muted/50 px-5 py-3.5 sm:rounded-b-md">
        <Button variant="secondary" onClick={onClose} disabled={saving}>
          Vazgeç
        </Button>
        <Button type="submit" loading={saving} icon="check">
          {member ? 'Kaydet' : 'Hesabı aç'}
        </Button>
      </div>
    </form>
  )
}
