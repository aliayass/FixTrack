import { apiUrl } from '../../auth/oidcConfig'
import { useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import type { Role } from '../../types'
import { useAuth } from '../../auth/AuthContext'
import { roleLabels } from '../../lib/status'
import { formatLongDate } from '../../lib/format'
import { Icon, type IconName } from '../ui/Icon'
import { Logo } from './Logo'
import { ThemeToggle } from './ThemeToggle'
import { QuickSearch } from './QuickSearch'

interface NavItem {
  to: string
  label: string
  icon: IconName
  roles?: Role[]
}

// Menü, backend'deki yetki kurallarıyla uyumlu: herkes görüntüler, teknisyene özel ekran ayrı.
const navItems: NavItem[] = [
  { to: '/', label: 'Atölye panosu', icon: 'dashboard' },
  { to: '/service-orders', label: 'Servis defteri', icon: 'clipboard' },
  { to: '/my-services', label: 'Tezgâhım', icon: 'wrench', roles: ['Technician'] },
  { to: '/customers', label: 'Müşteriler', icon: 'users' },
  { to: '/staff', label: 'Personel', icon: 'lock', roles: ['Admin'] },
]

function useVisibleNav() {
  const { hasRole } = useAuth()
  return navItems.filter((item) => !item.roles || hasRole(...item.roles))
}

function UserBlock({ onLogout }: { onLogout: () => void }) {
  const { user } = useAuth()
  if (!user) return null
  return (
    <div className="flex items-center gap-3">
      <div className="text-right leading-tight">
        <p className="text-[13px] font-medium text-white">{user.name}</p>
        <p className="font-mono text-[10px] tracking-[0.14em] text-ink-muted uppercase">
          {user.roles.map((r) => roleLabels[r]).join(', ')}
        </p>
      </div>
      <button
        type="button"
        onClick={onLogout}
        className="flex size-9 items-center justify-center rounded-[5px] border border-ink-line text-ink-muted hover:border-ink-muted hover:text-white"
        aria-label="Çıkış yap"
        title="Çıkış yap"
      >
        <Icon name="logout" className="size-[18px]" />
      </button>
    </div>
  )
}

export function AppLayout() {
  const [mobileOpen, setMobileOpen] = useState(false)
  const location = useLocation()
  const { logout } = useAuth()
  const items = useVisibleNav()

  const [searchOpen, setSearchOpen] = useState(false)

  // Ctrl+K (Mac'te Cmd+K) her ekrandan hızlı aramayı açar.
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setSearchOpen((open) => !open)
      }
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [])

  function handleLogout() {
    // Tarayıcı API'nin /connect/logout adresine gider, oradan /login'e döner.
    void logout()
  }

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-30 bg-ink text-white print:hidden">
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-8 px-4 sm:px-6 lg:px-8">
          <Logo inverted />

          {/* Masaüstü sekmeler */}
          <nav className="hidden h-full items-stretch gap-1 md:flex">
            {items.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `relative flex items-center gap-2 px-3 text-[13.5px] font-medium transition-colors ${
                    isActive
                      ? 'text-white after:absolute after:inset-x-3 after:bottom-0 after:h-[3px] after:bg-brand'
                      : 'text-ink-muted hover:text-white'
                  }`
                }
              >
                <Icon name={item.icon} className="size-4" />
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="ml-auto flex items-center gap-3">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex h-9 items-center gap-2 rounded-[5px] border border-ink-line px-2.5 text-ink-muted hover:border-ink-muted hover:text-white"
              aria-label="Hızlı arama"
            >
              <Icon name="search" className="size-4" />
              <span className="hidden text-[13px] lg:inline">Ara</span>
              <kbd className="hidden rounded-[3px] border border-ink-line px-1 font-mono text-[10px] lg:inline">Ctrl K</kbd>
            </button>
            <div className="hidden md:block">
              <ThemeToggle />
            </div>
            <div className="hidden md:block">
              <UserBlock onLogout={handleLogout} />
            </div>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen((open) => !open)}
            className="flex size-9 items-center justify-center rounded-[5px] border border-ink-line text-ink-muted md:hidden"
            aria-label={mobileOpen ? 'Menüyü kapat' : 'Menüyü aç'}
            aria-expanded={mobileOpen}
          >
            <Icon name={mobileOpen ? 'x' : 'menu'} />
          </button>
        </div>

        {/* Mobil açılır menü */}
        {mobileOpen && (
          <div className="animate-pop-in border-t border-ink-line px-4 pt-2 pb-4 md:hidden">
            <nav className="flex flex-col">
              {items.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  onClick={() => setMobileOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-3 border-l-[3px] py-3 pl-3 text-sm font-medium ${
                      isActive ? 'border-brand text-white' : 'border-transparent text-ink-muted'
                    }`
                  }
                >
                  <Icon name={item.icon} className="size-[18px]" />
                  <span className="flex-1">{item.label}</span>
                  </NavLink>
              ))}
            </nav>
            <div className="mt-3 flex items-center justify-between gap-3 border-t border-ink-line pt-4">
              <UserBlock onLogout={handleLogout} />
              <ThemeToggle />
            </div>
          </div>
        )}

        {/* Alt şerit: tarih ve ortam bilgisi */}
        <div className="border-t border-ink-line">
          <div className="mx-auto flex h-7 max-w-7xl items-center justify-between px-4 font-mono text-[10.5px] tracking-[0.12em] text-ink-muted uppercase sm:px-6 lg:px-8">
            <span>{formatLongDate()}</span>
            {/* Geliştirme ortamında hangi API'ye bağlı olunduğunu gösterir. */}
            {import.meta.env.DEV && (
              <span className="flex items-center gap-1.5">
                <span className="size-1.5 rounded-full bg-emerald-400" />
                Geliştirme · {apiUrl.replace(/^https?:\/\//, '')}
              </span>
            )}
          </div>
        </div>
      </header>

      <QuickSearch open={searchOpen} onClose={() => setSearchOpen(false)} />

      <main key={location.pathname} className="mx-auto w-full max-w-7xl animate-fade-in px-4 py-7 sm:px-6 lg:px-8 lg:py-9">
        <Outlet />
      </main>
    </div>
  )
}
