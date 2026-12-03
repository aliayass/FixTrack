import { useState } from 'react'
import { Navigate, useLocation, useNavigate } from 'react-router-dom'
import type { Role } from '../types'
import { useAuth } from '../auth/AuthContext'
import { demoAccounts } from '../mocks/data'
import { roleLabels } from '../lib/status'
import { Logo } from '../components/layout/Logo'
import { Barcode } from '../components/service/Barcode'
import { Button } from '../components/ui/Button'
import { StatusBadge } from '../components/ui/StatusBadge'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

const roleDetails: Record<Role, string> = {
  Admin: 'Tüm işlemler, müşteri silme dahil',
  Receptionist: 'Cihaz kabulü, müşteri ve servis kaydı',
  Technician: 'Servisleri görüntüleme',
}

export function LoginPage() {
  useDocumentTitle('Giriş')
  const { user, login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [role, setRole] = useState<Role>('Admin')
  const [loading, setLoading] = useState(false)

  const from = (location.state as { from?: string } | null)?.from ?? '/'

  if (user) return <Navigate to={from} replace />

  async function handleLogin() {
    setLoading(true)
    await login(role)
    navigate(from, { replace: true })
  }

  return (
    <div className="flex min-h-screen flex-col">
      <div className="hazard-stripe h-1" aria-hidden="true" />

      <div className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-12 px-4 py-10 sm:px-8 lg:grid-cols-[1.1fr_440px] lg:gap-20">
        {/* Sol: ürün anlatımı */}
        <div>
          <Logo />
          <h1 className="mt-12 max-w-xl text-[40px] leading-[1.05] font-bold tracking-tight sm:text-[52px]">
            Tezgâhtaki her cihazın
            <br />
            <span className="text-brand">nerede olduğunu</span> bilin.
          </h1>
          <p className="mt-5 max-w-md text-[15px] leading-relaxed text-muted">
            Cihaz kabulünden teslimata kadar her servis fişi, her durum değişikliği ve onu yapan kişi tek bir defterde.
          </p>

          {/* Mühürlü süreç örneği */}
          <div className="mt-10 hidden flex-wrap items-center gap-x-3 gap-y-4 sm:flex" aria-hidden="true">
            <span className="inline-block rotate-[-2deg]">
              <StatusBadge status="Received" size="md" />
            </span>
            <span className="font-mono text-subtle">→</span>
            <span className="inline-block rotate-[1.5deg]">
              <StatusBadge status="Diagnosed" size="md" />
            </span>
            <span className="font-mono text-subtle">→</span>
            <span className="inline-block rotate-[-1deg]">
              <StatusBadge status="Repairing" size="md" />
            </span>
            <span className="font-mono text-subtle">→</span>
            <span className="inline-block rotate-[2deg]">
              <StatusBadge status="ReadyForPickup" size="md" />
            </span>
          </div>
        </div>

        {/* Sağ: fiş biçiminde giriş kartı */}
        <div className="rounded-md border border-border-strong bg-surface">
          <div className="flex items-center justify-between px-6 pt-5 pb-4">
            <div>
              <p className="font-mono text-[10.5px] tracking-[0.18em] text-subtle uppercase">Personel girişi</p>
              <h2 className="mt-1 text-2xl font-semibold">Vardiyaya başla</h2>
            </div>
            <Barcode value="FIXTRACK-STAFF" className="h-8 w-20 text-fg/80" />
          </div>

          <div className="ticket-notch border-t border-dashed border-border-strong" />

          <div className="px-6 pt-5 pb-6">
            <div className="mb-5 border-l-[3px] border-amber-500 bg-amber-500/10 px-3 py-2.5 text-xs leading-relaxed text-muted">
              <p className="font-mono text-[10.5px] font-semibold tracking-[0.12em] text-amber-700 uppercase dark:text-amber-300">
                Demo modu
              </p>
              Arayüz örnek veriyle çalışıyor. API bağlandığında bu adım FixTrack giriş sayfasına yönlendirecek.
            </div>

            <fieldset>
              <legend className="mb-2 text-[12px] font-semibold tracking-[0.06em] text-muted uppercase">Rol seçin</legend>
              <div className="divide-y divide-dashed rounded-[5px] border border-border-strong">
                {Object.values(demoAccounts).map((mock) => {
                  const selected = role === mock.role
                  return (
                    <label
                      key={mock.role}
                      className={`flex cursor-pointer items-center gap-3 px-3.5 py-3 transition-colors ${selected ? 'bg-brand-soft/60' : 'hover:bg-surface-muted/70'}`}
                    >
                      <input
                        type="radio"
                        name="role"
                        value={mock.role}
                        checked={selected}
                        onChange={() => setRole(mock.role)}
                        className="peer sr-only"
                      />
                      <span
                        className={`flex size-[18px] shrink-0 items-center justify-center rounded-[3px] border-2 peer-focus-visible:ring-4 peer-focus-visible:ring-ring ${selected ? 'border-brand bg-brand' : 'border-border-strong bg-surface'}`}
                      >
                        {selected && (
                          <svg viewBox="0 0 12 12" className="size-3 text-brand-fg" aria-hidden="true">
                            <path d="M2.5 6.5l2.2 2.2L9.5 3.8" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
                          </svg>
                        )}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className="text-sm font-semibold">{roleLabels[mock.role]}</span>
                          <span className="truncate text-xs text-subtle">{mock.fullName}</span>
                        </span>
                        <span className="block text-xs text-muted">{roleDetails[mock.role]}</span>
                      </span>
                    </label>
                  )
                })}
              </div>
            </fieldset>

            <Button className="mt-5 w-full" onClick={handleLogin} loading={loading}>
              Giriş yap
            </Button>
          </div>
        </div>
      </div>

      <footer className="mx-auto w-full max-w-6xl px-4 pb-6 font-mono text-[10.5px] tracking-[0.12em] text-subtle uppercase sm:px-8">
        FixTrack · Teknik servis takip sistemi
      </footer>
    </div>
  )
}
