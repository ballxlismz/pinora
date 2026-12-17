import { ChevronLeft, ChevronRight, X } from 'lucide-react'
import { useEffect } from 'react'

export interface LightboxSlide {
  src: string
  caption: string
}

interface ImageLightboxProps {
  slides: LightboxSlide[]
  index: number
  onIndexChange: (nextIndex: number) => void
  onClose: () => void
}

export function ImageLightbox({ slides, index, onIndexChange, onClose }: ImageLightboxProps) {
  const active = slides[index]
  const hasMultiple = slides.length > 1

  useEffect(() => {
    if (!active || !hasMultiple) return
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') {
        event.preventDefault()
        onIndexChange((index + 1) % slides.length)
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault()
        onIndexChange((index - 1 + slides.length) % slides.length)
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [active, hasMultiple, index, onIndexChange, slides.length])

  if (!active) return null

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center p-4 sm:p-10"
      role="dialog"
      aria-modal="true"
      aria-label={`ดูรูปภาพ: ${active.caption}`}
    >
      <div
        className="animate-fade-in fixed inset-0 bg-black/75 backdrop-blur-md"
        onClick={onClose}
      />

      {hasMultiple && (
        <>
          <button
            type="button"
            onClick={() => onIndexChange((index - 1 + slides.length) % slides.length)}
            className="fixed left-3 top-1/2 z-20 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#18122b] shadow-lg transition-transform hover:scale-105 sm:left-6 cursor-pointer dark:bg-[#1e1930]/90 dark:text-white dark:ring-1 dark:ring-white/15"
            aria-label="รูปก่อนหน้า"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={() => onIndexChange((index + 1) % slides.length)}
            className="fixed right-3 top-1/2 z-20 inline-flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-[#18122b] shadow-lg transition-transform hover:scale-105 sm:right-6 cursor-pointer dark:bg-[#1e1930]/90 dark:text-white dark:ring-1 dark:ring-white/15"
            aria-label="รูปถัดไป"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </>
      )}

      <figure className="animate-modal-pop relative z-10 flex max-h-[90vh] max-w-4xl flex-col items-center">
        <div className="mb-3 flex w-full items-center justify-between gap-3">
          {hasMultiple ? (
            <span className="rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-[#18122b] tabular-nums shadow-sm dark:bg-[#1e1930]/90 dark:text-white dark:ring-1 dark:ring-white/15">
              {index + 1} / {slides.length}
            </span>
          ) : (
            <span />
          )}
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-full bg-white/92 text-[#18122b] shadow-lg transition-transform hover:scale-105 cursor-pointer dark:bg-[#1e1930]/92 dark:text-white dark:ring-1 dark:ring-white/15"
            aria-label="ปิดรูปภาพ"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <img
          src={active.src}
          alt={active.caption}
          className="max-h-[76vh] w-auto rounded-2xl object-contain shadow-2xl ring-1 ring-white/25"
        />

        {active.caption && (
          <figcaption className="mt-3 rounded-full bg-white/92 px-4 py-1.5 text-xs font-medium text-[#18122b] shadow-md backdrop-blur-md dark:bg-[#1e1930]/92 dark:text-white dark:ring-1 dark:ring-white/15">
            {active.caption}
          </figcaption>
        )}
      </figure>
    </div>
  )
}
