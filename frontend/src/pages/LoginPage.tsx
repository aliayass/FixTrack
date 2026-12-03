import { useState } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { Logo } from '../components/layout/Logo'
import { Barcode } from '../components/service/Barcode'
import { Button } from '../components/ui/Button'
import { StatusBadge } from '../components/ui/StatusBadge'
import { useDocumentTitle } from '../hooks/useDocumentTitle'

export function LoginPage() {
  useDocumentTitle('Giriş')
  const { user, login } = useAuth()
  const location = useLocation()
  const [loading, setLoading] = useState(false)

  const from = (location.state as { from?: string } | null)?.from ?? '/'

  if (user) return <Navigate to={from} replace />

  async function handleLogin() {
    setLoading(true)
    // Tarayıcı FixTrack giriş sayfasına (API) gider; girişten sonra /callback üzerinden
    // "from" adresine geri dönülür.
    await login(from)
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
            <p className="text-sm leading-relaxed text-muted">
              Personel hesabınızla giriş yapın. Giriş, FixTrack'in güvenli oturum sayfasında yapılır; şifreniz bu
              uygulamaya hiç gönderilmez.
            </p>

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
