import { useState, type FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import type { CreateServiceOrderRequest, CustomerResponse } from '../../types'
import { listCustomers } from '../../api/customers'
import { createServiceOrder } from '../../api/serviceOrders'
import { errorMessage, fieldErrors } from '../../api/errors'
import { serviceOrderLimits } from '../../api/validation'
import { useAsync } from '../../hooks/useAsync'
import { useAuth } from '../../auth/AuthContext'
import { accessoryPresets, conditionPresets, deviceIcon, deviceTypes } from '../../lib/devices'
import { formatStamp } from '../../lib/format'
import { Button } from '../../components/ui/Button'
import { buttonClass } from '../../components/ui/buttonStyles'
import { Card, CardHeader, PageHeader } from '../../components/ui/Card'
import { ErrorAlert } from '../../components/ui/EmptyState'
import { Field, Input, Textarea } from '../../components/ui/Field'
import { Icon } from '../../components/ui/Icon'
import { useToast } from '../../components/ui/toastContext'
import { Barcode } from '../../components/service/Barcode'
import { CustomerFormModal } from '../customers/CustomerFormModal'
import { CustomerPicker } from './CustomerPicker'
import { useDocumentTitle } from '../../hooks/useDocumentTitle'

type FormState = Omit<CreateServiceOrderRequest, 'serialNumber' | 'receivedAccessories'> & {
  serialNumber: string
  receivedAccessories: string
}

type TextKey = keyof typeof serviceOrderLimits

function splitList(value: string): string[] {
  return value
    .split(',')
    .map((v) => v.trim())
    .filter(Boolean)
}

function Chip({ active, onClick, children }: { active: boolean; onClick: () => void; children: string }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`inline-flex items-center gap-1 rounded-[3px] border px-2 py-1 text-xs font-medium transition-colors ${
        active ? 'border-fg bg-fg text-canvas' : 'border-border-strong text-muted hover:border-fg/60 hover:text-fg'
      }`}
    >
      {active ? <Icon name="check" className="size-3" /> : <Icon name="plus" className="size-3" />}
      {children}
    </button>
  )
}

export function NewServiceOrderPage() {
  useDocumentTitle('Cihaz kabul')
  const navigate = useNavigate()
  const toast = useToast()
  const { user } = useAuth()
  const [searchParams] = useSearchParams()
  const { data: customers, reload: reloadCustomers } = useAsync(listCustomers, [])
  const [extraCustomers, setExtraCustomers] = useState<CustomerResponse[]>([])
  const [customerModalOpen, setCustomerModalOpen] = useState(false)
  const [otherDevice, setOtherDevice] = useState(false)

  const [form, setForm] = useState<FormState>({
    customerId: searchParams.get('customerId') ?? '',
    deviceType: '',
    brand: '',
    model: '',
    serialNumber: '',
    physicalCondition: '',
    customerComplaint: '',
    receivedAccessories: '',
  })
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const allCustomers = [
    ...extraCustomers,
    ...(customers ?? []).filter((c) => !extraCustomers.some((e) => e.customerId === c.customerId)),
  ]
  const selectedCustomer = allCustomers.find((c) => c.customerId === form.customerId)

  function set<K extends keyof FormState>(key: K, value: FormState[K]) {
    setForm((prev) => ({ ...prev, [key]: value }))
    // Kullanıcı alanı düzeltmeye başlayınca o alanın hata mesajını kaldır.
    setErrors((prev) => {
      if (!prev[key]) return prev
      const next = { ...prev }
      delete next[key]
      return next
    })
  }

  function toggleAccessory(item: string) {
    const list = splitList(form.receivedAccessories)
    const next = list.includes(item) ? list.filter((a) => a !== item) : [...list, item]
    set('receivedAccessories', next.join(', '))
  }

  function addCondition(item: string) {
    const current = form.physicalCondition.trim()
    if (current.includes(item)) return
    set('physicalCondition', current ? `${current.replace(/[.,;]$/, '')}, ${item.toLocaleLowerCase('tr-TR')}` : item)
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setSaving(true)
    setErrors({})
    setFormError(null)
    try {
      const created = await createServiceOrder({
        ...form,
        serialNumber: form.serialNumber.trim() || null,
        receivedAccessories: form.receivedAccessories.trim() || null,
      })
      toast.show(`${created.serviceNumber} numaralı fiş açıldı.`)
      navigate(`/service-orders/${created.serviceOrderId}`)
    } catch (error) {
      const byField = fieldErrors(error)
      setErrors(byField)
      setFormError(Object.keys(byField).length ? 'Fişte eksik veya hatalı alanlar var.' : errorMessage(error))
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } finally {
      setSaving(false)
    }
  }

  const textField = (key: TextKey, label: string, opts: { required?: boolean; placeholder?: string; multiline?: boolean; hint?: string; mono?: boolean }) => {
    const value = form[key]
    const common = {
      id: key,
      value,
      maxLength: serviceOrderLimits[key],
      placeholder: opts.placeholder,
      invalid: !!errors[key],
    }
    return (
      <Field
        id={key}
        label={label}
        required={opts.required}
        error={errors[key]}
        hint={opts.hint}
        counter={opts.multiline ? { length: value.length, max: serviceOrderLimits[key] } : undefined}
      >
        {opts.multiline ? (
          <Textarea {...common} rows={3} onChange={(e) => set(key, e.target.value)} />
        ) : (
          <Input {...common} autoComplete="off" className={opts.mono ? 'font-mono' : ''} onChange={(e) => set(key, e.target.value)} />
        )}
      </Field>
    )
  }

  const accessories = splitList(form.receivedAccessories)

  return (
    <>
      <PageHeader
        back={
          <Link to="/service-orders" className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-muted hover:text-fg">
            <Icon name="arrowLeft" className="size-4" />
            Servis defteri
          </Link>
        }
        eyebrow="Yeni iş emri"
        title="Cihaz kabul formu"
        description="Cihazı tezgâhta teslim alırken doldurun. Yıldızlı alanlar zorunludur."
      />

      <form onSubmit={handleSubmit} noValidate className="grid grid-cols-[minmax(0,1fr)] gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="space-y-5">
          {formError && <ErrorAlert message={formError} />}

          <Card>
            <CardHeader
              index="01"
              title="Müşteri"
              action={
                <Button variant="secondary" size="sm" icon="userPlus" aria-label="Yeni müşteri" onClick={() => setCustomerModalOpen(true)}>
                  <span className="hidden sm:inline">Yeni müşteri</span>
                </Button>
              }
            />
            <div className="p-5">
              <Field id="customerId" label="Cihazı getiren" required error={errors.customerId}>
                <CustomerPicker
                  id="customerId"
                  customers={allCustomers}
                  value={form.customerId}
                  onChange={(id) => set('customerId', id)}
                  invalid={!!errors.customerId}
                />
              </Field>
            </div>
          </Card>

          <Card>
            <CardHeader index="02" title="Cihaz" />
            <div className="space-y-5 p-5">
              <Field id="deviceType" label="Cihaz türü" required error={errors.deviceType}>
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-8" role="radiogroup" aria-label="Cihaz türü">
                  {deviceTypes.map((d) => {
                    const active = !otherDevice && form.deviceType === d.value
                    return (
                      <button
                        key={d.value}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => {
                          setOtherDevice(false)
                          set('deviceType', d.value)
                        }}
                        className={`flex flex-col items-center gap-1.5 rounded-[5px] border px-1 py-2.5 text-[11px] font-medium transition-colors ${
                          active ? 'border-brand bg-brand-soft text-brand' : 'border-border-strong text-muted hover:border-fg/50 hover:text-fg'
                        }`}
                      >
                        <Icon name={d.icon} className="size-5" />
                        <span className="leading-tight">{d.value}</span>
                      </button>
                    )
                  })}
                  <button
                    type="button"
                    role="radio"
                    aria-checked={otherDevice}
                    onClick={() => {
                      setOtherDevice(true)
                      set('deviceType', '')
                    }}
                    className={`flex flex-col items-center gap-1.5 rounded-[5px] border border-dashed px-1 py-2.5 text-[11px] font-medium transition-colors ${
                      otherDevice ? 'border-brand bg-brand-soft text-brand' : 'border-border-strong text-muted hover:text-fg'
                    }`}
                  >
                    <Icon name="device" className="size-5" />
                    Diğer
                  </button>
                </div>
                {otherDevice && (
                  <Input
                    id="deviceType"
                    className="mt-2"
                    value={form.deviceType}
                    onChange={(e) => set('deviceType', e.target.value)}
                    maxLength={serviceOrderLimits.deviceType}
                    placeholder="Cihaz türünü yazın (ör. Projeksiyon)"
                    invalid={!!errors.deviceType}
                    autoFocus
                  />
                )}
              </Field>
              <div className="grid gap-4 sm:grid-cols-3">
                {textField('brand', 'Marka', { required: true, placeholder: 'Lenovo' })}
                {textField('model', 'Model', { required: true, placeholder: 'ThinkPad T14' })}
                {textField('serialNumber', 'Seri no', { placeholder: 'İsteğe bağlı', mono: true })}
              </div>
            </div>
          </Card>

          <Card>
            <CardHeader index="03" title="Arıza bildirimi" />
            <div className="p-5">
              {textField('customerComplaint', 'Müşterinin anlattığı sorun', {
                required: true,
                multiline: true,
                placeholder: 'Müşterinin kendi ifadesiyle…',
              })}
            </div>
          </Card>

          <Card>
            <CardHeader index="04" title="Teslim alma tutanağı" />
            <div className="space-y-5 p-5">
              <div>
                {textField('physicalCondition', 'Fiziksel durum', {
                  required: true,
                  multiline: true,
                  placeholder: 'Çizik, kırık, ezik… teslim alma anındaki durum',
                })}
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {conditionPresets.map((item) => (
                    <Chip key={item} active={form.physicalCondition.toLocaleLowerCase('tr-TR').includes(item.toLocaleLowerCase('tr-TR'))} onClick={() => addCondition(item)}>
                      {item}
                    </Chip>
                  ))}
                </div>
              </div>
              <div>
                {textField('receivedAccessories', 'Alınan aksesuarlar', {
                  placeholder: 'Virgülle ayırın: Şarj adaptörü, kılıf',
                  hint: 'Cihazla birlikte teslim alınan her şey.',
                })}
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {accessoryPresets.map((item) => (
                    <Chip key={item} active={accessories.includes(item)} onClick={() => toggleAccessory(item)}>
                      {item}
                    </Chip>
                  ))}
                </div>
              </div>
            </div>
          </Card>

          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end xl:hidden">
            <Link to="/service-orders" className={buttonClass('secondary')}>
              Vazgeç
            </Link>
            <Button type="submit" loading={saving} icon="check">
              Fişi aç
            </Button>
          </div>
        </div>

        {/* Canlı fiş önizlemesi */}
        <aside className="hidden xl:block">
          <div className="sticky top-28">
            <div className="rounded-md border border-border-strong bg-surface">
              <div className="px-5 pt-4 pb-3">
                <p className="font-mono text-[10.5px] tracking-[0.18em] text-subtle uppercase">Fiş önizleme</p>
                <p className="mt-1 font-mono text-lg font-semibold">SRV-········-······</p>
                <Barcode value="SRV-PREVIEW-0000" className="mt-1.5 h-7 w-44 text-fg/30" />
              </div>
              <div className="ticket-notch border-t border-dashed border-border-strong" />
              <dl className="space-y-3 px-5 py-4 text-sm">
                <PreviewRow label="Müşteri" value={selectedCustomer?.fullName} sub={selectedCustomer?.phoneNumber} />
                <PreviewRow
                  label="Cihaz"
                  value={form.brand || form.model ? `${form.brand} ${form.model}`.trim() : undefined}
                  sub={form.deviceType}
                  icon={form.deviceType ? deviceIcon(form.deviceType) : undefined}
                />
                <PreviewRow label="Seri no" value={form.serialNumber || undefined} mono />
                <PreviewRow label="Şikayet" value={form.customerComplaint || undefined} clamp />
                <PreviewRow label="Aksesuar" value={accessories.length ? `${accessories.length} parça` : undefined} sub={accessories.join(', ')} />
              </dl>
              <div className="border-t border-dashed px-5 py-3 font-mono text-[11px] text-subtle">
                Teslim alan: {user?.name} · {formatStamp(new Date().toISOString())}
              </div>
              <div className="flex gap-2 border-t bg-surface-muted/50 p-3">
                <Link to="/service-orders" className={`${buttonClass('secondary')} flex-1`}>
                  Vazgeç
                </Link>
                <Button type="submit" loading={saving} icon="check" className="flex-1">
                  Fişi aç
                </Button>
              </div>
            </div>
            <p className="mt-3 px-1 text-xs leading-relaxed text-subtle">
              Fiş açıldığında servis numarası otomatik üretilir ve durum <span className="font-mono">TESLİM ALINDI</span> olarak başlar.
            </p>
          </div>
        </aside>
      </form>

      <CustomerFormModal
        open={customerModalOpen}
        onClose={() => setCustomerModalOpen(false)}
        onSaved={(customer) => {
          setCustomerModalOpen(false)
          setExtraCustomers((list) => [customer, ...list])
          set('customerId', customer.customerId)
          toast.show(`${customer.fullName} eklendi ve seçildi.`)
          reloadCustomers()
        }}
      />
    </>
  )
}

function PreviewRow({
  label,
  value,
  sub,
  mono = false,
  clamp = false,
  icon,
}: {
  label: string
  value?: string
  sub?: string
  mono?: boolean
  clamp?: boolean
  icon?: ReturnType<typeof deviceIcon>
}) {
  return (
    <div className="grid grid-cols-[72px_1fr] gap-3">
      <dt className="pt-0.5 font-mono text-[10.5px] tracking-[0.1em] text-subtle uppercase">{label}</dt>
      <dd className="min-w-0">
        {value ? (
          <>
            <p className={`flex items-center gap-1.5 font-medium ${mono ? 'font-mono text-[13px]' : ''} ${clamp ? 'line-clamp-3 font-normal' : 'truncate'}`}>
              {icon && <Icon name={icon} className="size-4 shrink-0 text-subtle" />}
              {value}
            </p>
            {sub && <p className="truncate text-xs text-muted">{sub}</p>}
          </>
        ) : (
          <p className="border-b border-dotted border-border-strong pt-3" aria-label="Boş" />
        )}
      </dd>
    </div>
  )
}
