import type { ServiceStatus, ServiceStatusHistoryResponse } from '../../types'
import { processSteps, statusMeta } from '../../lib/status'
import { formatStamp } from '../../lib/format'

// Servis sürecini atölye akışı olarak gösterir: Kabul → Teşhis → Onay → Onarım → Hazır → Teslim.
// Geçmişte hiç uğranmamış adımlar (ör. onay gerekmediyse) soluk ve "atlandı" olarak görünür.
export function StatusStepper({ status, histories }: { status: ServiceStatus; histories: ServiceStatusHistoryResponse[] }) {
  const canceled = status === 'Canceled'
  const visited = new Map(histories.map((h) => [h.newStatus, h.changedAt]))
  const reachedIndex = Math.max(...processSteps.map((s, i) => (visited.has(s) ? i : -1)))

  return (
    <div className="overflow-x-auto">
      <ol className="flex min-w-[430px] items-start pt-1">
        {processSteps.map((step, index) => {
          const done = visited.has(step)
          const current = !canceled && step === status
          const skipped = !done && index < reachedIndex
          const last = index === processSteps.length - 1
          return (
            <li key={step} className="relative flex-1">
              {!last && (
                <span
                  className={`absolute top-[9px] left-[calc(50%+12px)] h-0.5 w-[calc(100%-24px)] ${index < reachedIndex ? (canceled ? 'bg-danger/50' : 'bg-fg') : 'border-t-2 border-dashed border-border-strong bg-transparent'}`}
                  aria-hidden="true"
                />
              )}
              <div className="flex flex-col items-center text-center">
                <span
                  className={`flex size-5 items-center justify-center rounded-full border-2 ${
                    current
                      ? 'border-brand bg-brand ring-4 ring-ring'
                      : done
                        ? 'border-fg bg-fg'
                        : 'border-border-strong bg-surface'
                  }`}
                >
                  {done && !current && <span className="size-1.5 rounded-full bg-canvas" />}
                </span>
                <span
                  className={`mt-2 font-mono text-[11px] font-semibold tracking-wider uppercase ${current ? 'text-brand' : done ? 'text-fg' : 'text-subtle'}`}
                >
                  {statusMeta[step].short}
                </span>
                <span className="mt-0.5 font-mono text-[10px] text-subtle">
                  {done ? formatStamp(visited.get(step)!).slice(0, 5) : skipped ? 'atlandı' : '—'}
                </span>
              </div>
            </li>
          )
        })}
      </ol>
      {canceled && (
        <p className="mt-3 border-t border-dashed pt-3 text-center font-mono text-xs font-semibold tracking-wider text-danger uppercase">
          Süreç iptal edildi · {formatStamp(visited.get('Canceled')!)}
        </p>
      )}
    </div>
  )
}
