import {
  Check,
  Copy,
  ExternalLink,
  FileText,
  FolderInput,
  Globe,
  Image as ImageIcon,
  Pencil,
  Play,
  StickyNote,
  Trash2,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { resolveAssetUrl } from '../data/assets'
import type { Board, PinItem } from '../types/pinora'
import {
  formatRelativeTime,
  formatStorageSize,
  getSafeExternalUrl,
  ITEM_TYPE_META,
} from '../utils/contentDetector'

interface ItemCardProps {
  item: PinItem
  board?: Board
  allBoards?: Board[]
  onToggleTask: (taskId: string) => void
  onEdit?: (item: PinItem) => void
  onMove?: (item: PinItem, targetBoard: Board) => void
  onDelete: (item: PinItem) => void
  onOpenBoard?: (board: Board) => void
  onPreviewImage: (item: PinItem) => void
  naturalAspect?: boolean
}

export function ItemCard({
  item,
  board,
  allBoards,
  onToggleTask,
  onEdit,
  onMove,
  onDelete,
  onOpenBoard,
  onPreviewImage,
  naturalAspect = true,
}: ItemCardProps) {
  const [copied, setCopied] = useState(false)
  const [moveOpen, setMoveOpen] = useState(false)
  const moveRef = useRef<HTMLDivElement>(null)
  const thumb = resolveAssetUrl(item.thumbnailUrl)
  const safeUrl = getSafeExternalUrl(item.url)
  const meta = ITEM_TYPE_META[item.type]

  const movableBoards = allBoards?.filter((b) => b.status === 'active' && b.id !== item.boardId) ?? []

  useEffect(() => {
    if (!moveOpen) return
    const handleOutside = (event: MouseEvent) => {
      if (moveRef.current && !moveRef.current.contains(event.target as Node)) {
        setMoveOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [moveOpen])

  const handleCopyUrl = async () => {
    const value = item.url ?? item.content ?? item.title
    try {
      await navigator.clipboard.writeText(value)
      setCopied(true)
      window.setTimeout(() => setCopied(false), 1600)
    } catch {
      // Clipboard API may be unavailable
    }
  }

  return (
    <article
      className={`glass-card group/item animate-fade-up relative flex flex-col rounded-[22px] ${
        moveOpen ? 'z-20' : ''
      }`}
    >
      {/* Visual header for image or video */}
      {(item.type === 'image' || item.type === 'video') && thumb && (
        <button
          type="button"
          onClick={() => {
            if (item.type === 'image') {
              onPreviewImage(item)
            } else if (safeUrl) {
              window.open(safeUrl, '_blank', 'noopener,noreferrer')
            } else {
              onPreviewImage(item)
            }
          }}
          className="relative block w-full overflow-hidden rounded-t-[22px] bg-brand-mist text-left cursor-pointer"
          aria-label={item.type === 'image' ? `ดูรูปขนาดเต็ม: ${item.title}` : `เปิดวิดีโอ: ${item.title}`}
        >
          <img
            src={thumb}
            alt={item.title}
            loading="lazy"
            className={`w-full object-cover transition-transform duration-500 ease-out group-hover/item:scale-[1.035] ${
              naturalAspect && item.type === 'image' ? 'max-h-[380px] h-auto' : 'h-44'
            }`}
          />
          {item.type === 'video' && (
            <>
              <span className="absolute inset-0 flex items-center justify-center bg-black/15 transition-colors group-hover/item:bg-black/28">
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-white/94 text-brand shadow-lg backdrop-blur-md">
                  <Play className="ml-0.5 h-4 w-4 fill-current" />
                </span>
              </span>
              {item.duration && (
                <span className="absolute bottom-2.5 right-2.5 rounded-full bg-black/75 px-2 py-0.5 text-[11px] font-semibold text-white tabular-nums backdrop-blur-xs">
                  {item.duration}
                </span>
              )}
            </>
          )}
        </button>
      )}

      {/* Body */}
      <div className="flex flex-1 flex-col gap-2 p-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex min-w-0 flex-wrap items-center gap-1.5">
            <span
              className={`rounded-full px-2 py-0.5 text-[10.5px] font-semibold ${meta.chipBg} ${meta.chipText}`}
            >
              {meta.labelTh}
            </span>
            {board && onOpenBoard && (
              <button
                type="button"
                onClick={() => onOpenBoard(board)}
                className="max-w-[130px] truncate rounded-full bg-brand-mist px-2 py-0.5 text-[10.5px] font-medium text-ink-secondary transition-colors hover:bg-brand-soft hover:text-brand-ink cursor-pointer"
              >
                {board.title}
              </button>
            )}
          </div>

          {/* Hover / mobile quick action buttons */}
          <div
            className={`flex shrink-0 items-center gap-0.5 transition-opacity ${
              moveOpen
                ? 'opacity-100'
                : 'opacity-100 sm:opacity-0 sm:group-hover/item:opacity-100 sm:focus-within:opacity-100'
            }`}
          >
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(item)}
                className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted hover:bg-brand-soft hover:text-brand-ink cursor-pointer"
                aria-label={`แก้ไข ${item.title}`}
                title="แก้ไขรายการ"
              >
                <Pencil className="h-3.5 w-3.5" />
              </button>
            )}

            {onMove && movableBoards.length > 0 && (
              <div className="relative" ref={moveRef}>
                <button
                  type="button"
                  onClick={() => setMoveOpen((prev) => !prev)}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted hover:bg-brand-soft hover:text-brand-ink cursor-pointer"
                  aria-label={`ย้าย ${item.title} ไปบอร์ดอื่น`}
                  title="ย้ายไปบอร์ดอื่น"
                >
                  <FolderInput className="h-3.5 w-3.5" />
                </button>
                {moveOpen && (
                  <div
                    role="menu"
                    className="glass-panel-strong animate-modal-pop absolute right-0 top-8 z-30 w-44 rounded-2xl p-1.5 text-xs"
                  >
                    <p className="px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-ink-muted">
                      ย้ายไปยังบอร์ด
                    </p>
                    {movableBoards.map((target) => (
                      <button
                        key={target.id}
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setMoveOpen(false)
                          onMove(item, target)
                        }}
                        className="flex w-full items-center truncate rounded-xl px-2.5 py-1.5 text-left font-medium text-ink-secondary transition-colors hover:bg-brand-mist hover:text-brand-ink cursor-pointer"
                      >
                        <span className="truncate">{target.title}</span>
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}

            <button
              type="button"
              onClick={() => onDelete(item)}
              className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/20 dark:hover:text-rose-300 cursor-pointer"
              aria-label={`ลบ ${item.title}`}
              title="ลบรายการนี้"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>

        {/* Type-specific content */}
        {item.type === 'task' ? (
          <button
            type="button"
            role="checkbox"
            aria-checked={Boolean(item.completed)}
            onClick={() => onToggleTask(item.id)}
            className="flex items-start gap-2.5 text-left cursor-pointer"
          >
            <span
              className={`mt-0.5 inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border transition-all ${
                item.completed
                  ? 'animate-check-pop border-brand bg-brand text-white'
                  : 'border-violet-300 bg-white hover:border-brand dark:border-white/25 dark:bg-white/[0.04]'
              }`}
            >
              {item.completed && <Check className="h-2.5 w-2.5 stroke-[3.2]" />}
            </span>
            <span
              className={`text-[13.5px] font-medium leading-snug ${
                item.completed ? 'text-ink-muted line-through' : 'text-ink'
              }`}
            >
              {item.title}
            </span>
          </button>
        ) : item.type === 'file' ? (
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600 ring-1 ring-indigo-100 dark:bg-indigo-500/18 dark:text-indigo-300 dark:ring-indigo-400/25">
              <FileText className="h-4 w-4" />
              <span className="mt-0.5 text-[9px] font-bold tracking-wider">
                {(item.fileExt ?? 'FILE').slice(0, 4)}
              </span>
            </div>
            <div className="min-w-0 flex-1">
              <h3 className="truncate text-[13.5px] font-semibold text-ink" title={item.title}>
                {item.title}
              </h3>
              <p className="mt-0.5 text-[11.5px] text-ink-muted tabular-nums">
                {formatStorageSize(item.sizeMb)}
              </p>
              {item.content && (
                <p className="mt-1 text-xs leading-relaxed text-ink-secondary line-clamp-2">
                  {item.content}
                </p>
              )}
            </div>
          </div>
        ) : item.type === 'link' ? (
          <div className="space-y-1.5">
            <h3 className="text-[13.5px] font-semibold leading-snug text-ink">{item.title}</h3>
            {item.content && (
              <p className="text-xs leading-relaxed text-ink-secondary line-clamp-2">
                {item.content}
              </p>
            )}
            <div className="flex items-center justify-between gap-2 pt-1">
              <span className="inline-flex min-w-0 items-center gap-1.5 text-xs font-medium text-brand-ink">
                <Globe className="h-3.5 w-3.5 shrink-0" />
                <span className="truncate">{item.domain ?? item.url}</span>
              </span>
              <div className="flex shrink-0 items-center gap-0.5">
                <button
                  type="button"
                  onClick={() => void handleCopyUrl()}
                  className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted hover:bg-brand-soft hover:text-brand-ink cursor-pointer"
                  title="คัดลอกลิงก์"
                  aria-label="คัดลอกลิงก์"
                >
                  {copied ? (
                    <Check className="h-3.5 w-3.5 text-emerald-500 dark:text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
                {safeUrl && (
                  <a
                    href={safeUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-ink-muted hover:bg-brand-soft hover:text-brand-ink"
                    title="เปิดลิงก์ในแท็บใหม่"
                    aria-label={`เปิดลิงก์ ${item.title}`}
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </div>
          </div>
        ) : item.type === 'note' ? (
          <div className="space-y-1.5 rounded-2xl bg-amber-50/45 p-2.5 ring-1 ring-amber-200/40 dark:bg-amber-500/10 dark:ring-amber-400/20">
            <div className="flex items-start gap-2">
              <StickyNote className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-500 dark:text-amber-400" />
              <h3 className="text-[13.5px] font-semibold leading-snug text-ink">{item.title}</h3>
            </div>
            {item.content && (
              <p className="whitespace-pre-line text-xs leading-relaxed text-ink-secondary line-clamp-6">
                {item.content}
              </p>
            )}
          </div>
        ) : (
          <div className="space-y-1">
            {!thumb && (
              <div className="mb-2 flex h-24 items-center justify-center rounded-xl bg-brand-mist text-brand-ink/60">
                {item.type === 'video' ? (
                  <Play className="h-6 w-6" />
                ) : (
                  <ImageIcon className="h-6 w-6" />
                )}
              </div>
            )}
            <h3 className="text-[13.5px] font-semibold leading-snug text-ink">{item.title}</h3>
            {item.content && (
              <p className="text-xs leading-relaxed text-ink-secondary line-clamp-2">
                {item.content}
              </p>
            )}
            {item.type === 'video' && safeUrl && (
              <a
                href={safeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 pt-0.5 text-xs font-medium text-brand-ink hover:underline"
              >
                <span>เปิดบน {item.domain ?? 'เว็บ'}</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        )}

        {/* Tags + timestamp footer */}
        {(item.tags.length > 0 || item.type !== 'task') && (
          <div className="flex items-center justify-between gap-2 pt-1 text-[10.5px] text-ink-muted">
            <div className="flex min-w-0 flex-wrap items-center gap-1">
              {item.tags.slice(0, 3).map((tag) => (
                <span
                  key={tag}
                  className="rounded-md bg-brand-mist px-1.5 py-0.5 text-[10px] font-medium text-ink-secondary"
                >
                  #{tag}
                </span>
              ))}
            </div>
            <span className="shrink-0">{formatRelativeTime(item.updatedAt)}</span>
          </div>
        )}
      </div>
    </article>
  )
}
