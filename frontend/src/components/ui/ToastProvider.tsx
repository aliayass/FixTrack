import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { Icon } from './Icon'
import { ToastContext, type ToastApi, type ToastTone } from './toastContext'

interface Toast {
  id: number
  message: string
  tone: ToastTone
}

let nextId = 1

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<Toast[]>([])

  const show = useCallback((message: string, tone: ToastTone = 'success') => {
    const id = nextId++
    setToasts((list) => [...list, { id, message, tone }])
    setTimeout(() => setToasts((list) => list.filter((t) => t.id !== id)), 3500)
  }, [])

  const api = useMemo<ToastApi>(() => ({ show }), [show])

  return (
    <ToastContext.Provider value={api}>
      {children}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-[60] print:hidden flex flex-col items-center gap-2 px-4 sm:inset-x-auto sm:right-6 sm:bottom-6 sm:items-end">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            role="status"
            className="pointer-events-auto flex w-full max-w-sm animate-pop-in items-center gap-3 rounded-md border border-ink-line bg-ink px-4 py-3 text-sm font-medium text-white shadow-lg"
          >
            <span
              className={`flex size-6 shrink-0 items-center justify-center rounded-[3px] ${toast.tone === 'success' ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400' : 'bg-danger-soft text-danger'}`}
            >
              <Icon name={toast.tone === 'success' ? 'check' : 'alert'} className="size-4" />
            </span>
            {toast.message}
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}
