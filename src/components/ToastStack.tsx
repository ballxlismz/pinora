import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react'
import type { ToastMessage } from '../types/pinora'

interface ToastStackProps {
  toasts: ToastMessage[]
  onDismiss: (id: string) => void
}

export function ToastStack({ toasts, onDismiss }: ToastStackProps) {
  if (toasts.length === 0) return null

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="pointer-events-none fixed bottom-5 right-5 z-[70] flex w-[calc(100vw-2.5rem)] max-w-sm flex-col gap-2"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.tone === 'success'
            ? CheckCircle2
            : toast.tone === 'warning'
              ? AlertCircle
              : Info
        const iconColor =
          toast.tone === 'success'
            ? 'text-emerald-500 dark:text-emerald-400'
            : toast.tone === 'warning'
              ? 'text-amber-500 dark:text-amber-400'
              : 'text-brand-ink'

        return (
          <div
            key={toast.id}
            className="glass-panel-strong animate-modal-pop pointer-events-auto flex items-start gap-2.5 rounded-2xl px-3.5 py-3 text-sm"
          >
            <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${iconColor}`} />
            <div className="min-w-0 flex-1">
              <p className="font-semibold text-ink leading-snug">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs text-ink-secondary">{toast.description}</p>
              )}
            </div>
            {toast.actionLabel && toast.onAction && (
              <button
                type="button"
                onClick={() => {
                  toast.onAction?.()
                  onDismiss(toast.id)
                }}
                className="shrink-0 rounded-lg bg-brand-soft px-2.5 py-1 text-xs font-semibold text-brand-ink transition-colors hover:bg-brand/25 cursor-pointer"
              >
                {toast.actionLabel}
              </button>
            )}
            <button
              type="button"
              onClick={() => onDismiss(toast.id)}
              className="shrink-0 rounded-lg p-1 text-ink-muted hover:bg-brand-soft hover:text-ink cursor-pointer"
              aria-label="ปิดการแจ้งเตือน"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )
      })}
    </div>
  )
}
