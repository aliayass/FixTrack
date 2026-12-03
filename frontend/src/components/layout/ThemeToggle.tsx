import { useState } from 'react'
import { applyTheme, readTheme, type ThemePreference } from '../../lib/theme'

const options: { value: ThemePreference; label: string; icon: string }[] = [
  { value: 'light', label: 'Açık tema', icon: 'M12 4V2M12 22v-2M4 12H2M22 12h-2M5.6 5.6 4.2 4.2M19.8 19.8l-1.4-1.4M5.6 18.4l-1.4 1.4M19.8 4.2l-1.4 1.4M12 17a5 5 0 1 0 0-10 5 5 0 0 0 0 10' },
  { value: 'system', label: 'Sistem teması', icon: 'M3 5h18v11H3zM9 20h6M12 16v4' },
  { value: 'dark', label: 'Koyu tema', icon: 'M20 14.5A8 8 0 0 1 9.5 4 8 8 0 1 0 20 14.5' },
]

// Üst bardaki üç konumlu anahtar (açık / sistem / koyu).
export function ThemeToggle() {
  const [theme, setTheme] = useState<ThemePreference>(readTheme)

  return (
    <div className="flex rounded-[5px] border border-ink-line p-0.5" role="radiogroup" aria-label="Tema">
      {options.map((option) => {
        const active = theme === option.value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={active}
            aria-label={option.label}
            title={option.label}
            onClick={() => {
              setTheme(option.value)
              applyTheme(option.value)
            }}
            className={`flex size-7 items-center justify-center rounded-[3px] transition-colors ${active ? 'bg-white/12 text-white' : 'text-ink-muted hover:text-white'}`}
          >
            <svg viewBox="0 0 24 24" className="size-[15px]" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d={option.icon} />
            </svg>
          </button>
        )
      })}
    </div>
  )
}
