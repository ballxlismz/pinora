import {
  ArrowRight,
  CheckSquare,
  Download,
  FileText,
  FolderPlus,
  Image as ImageIcon,
  LayoutGrid,
  Link2,
  Moon,
  PlayCircle,
  PlusCircle,
  Search,
  Sparkles,
  StickyNote,
  Sun,
  X,
} from 'lucide-react'
import { useEffect, useMemo, useRef, useState } from 'react'
import { resolveAssetUrl } from '../data/assets'
import type { Board, ItemType, PinItem } from '../types/pinora'
import { detectTextPayload, ITEM_TYPE_META, suggestBoardForText } from '../utils/contentDetector'

interface SearchPaletteProps {
  open: boolean
  query: string
  isDark: boolean
  boards: Board[]
  items: PinItem[]
  onQueryChange: (value: string) => void
  onClose: () => void
  onSelectBoard: (board: Board) => void
  onSelectItem: (item: PinItem, board?: Board) => void
  onQuickSaveText: (boardId: string, text: string) => void
  onCreateBoard: () => void
  onOpenSaveModal: () => void
  onOpenTasks: () => void
  onToggleTheme: () => void
  onExportBackup: () => void
}

const ITEM_ICONS: Record<ItemType, typeof Link2> = {
  image: ImageIcon,
  video: PlayCircle,
  file: FileText,
  link: Link2,
  note: StickyNote,
  task: CheckSquare,
}

type PaletteEntry =
  | { kind: 'board'; board: Board }
  | { kind: 'item'; item: PinItem; board?: Board }
  | { kind: 'quick-save'; text: string; board: Board }
  | { kind: 'action'; id: string; label: string; hint: string; icon: typeof FolderPlus; run: () => void }

export function SearchPalette({
  open,
  query,
  isDark,
  boards,
  items,
  onQueryChange,
  onClose,
  onSelectBoard,
  onSelectItem,
  onQuickSaveText,
  onCreateBoard,
  onOpenSaveModal,
  onOpenTasks,
  onToggleTheme,
  onExportBackup,
}: SearchPaletteProps) {
  const inputRef = useRef<HTMLInputElement>(null)
  const boardMap = useMemo(() => new Map(boards.map((b) => [b.id, b])), [boards])
  const activeBoards = useMemo(() => boards.filter((b) => b.status === 'active'), [boards])

  const trimmed = query.trim()
  const suggestedBoard = useMemo(
    () => suggestBoardForText(trimmed, activeBoards)?.board ?? activeBoards[0] ?? null,
    [activeBoards, trimmed],
  )

  const results = useMemo(() => {
    const q = trimmed.toLowerCase()
    const activeIds = new Set(activeBoards.map((b) => b.id))
    const activeItems = items.filter((item) => activeIds.has(item.boardId))

    if (!q) {
      return {
        boards: activeBoards.slice(0, 4),
        items: activeItems.slice(0, 5),
      }
    }

    const matchedBoards = activeBoards
      .filter((b) => `${b.title} ${b.subtitle} ${b.category}`.toLowerCase().includes(q))
      .slice(0, 5)

    const matchedItems = activeItems
      .filter((item) =>
        `${item.title} ${item.content ?? ''} ${item.domain ?? ''} ${item.tags.join(' ')} ${item.fileName ?? ''}`
          .toLowerCase()
          .includes(q),
      )
      .slice(0, 8)

    return { boards: matchedBoards, items: matchedItems }
  }, [activeBoards, items, trimmed])

  const quickActions = useMemo<PaletteEntry[]>(
    () =>
      trimmed
        ? []
        : [
            {
              kind: 'action',
              id: 'new-board',
              label: 'สร้างบอร์ดใหม่',
              hint: 'จัดหมวดหมู่ใหม่',
              icon: FolderPlus,
              run: onCreateBoard,
            },
            {
              kind: 'action',
              id: 'quick-save',
              label: 'บันทึกการ์ดใหม่ (โหมดละเอียด)',
              hint: 'ลิงก์ / รูป / ไฟล์ / โน้ต',
              icon: PlusCircle,
              run: onOpenSaveModal,
            },
            {
              kind: 'action',
              id: 'tasks',
              label: 'เปิดหน้าจัดการงาน (Tasks)',
              hint: 'ดูงานที่ยังไม่เสร็จ',
              icon: CheckSquare,
              run: onOpenTasks,
            },
            {
              kind: 'action',
              id: 'toggle-theme',
              label: isDark ? 'สลับเป็นโหมดสว่าง (Light Mode)' : 'สลับเป็นโหมดมืด (Dark Mode)',
              hint: 'เปลี่ยนธีมสี',
              icon: isDark ? Sun : Moon,
              run: onToggleTheme,
            },
            {
              kind: 'action',
              id: 'export',
              label: 'สำรองข้อมูลเป็นไฟล์ JSON',
              hint: 'ดาวน์โหลดเก็บไว้',
              icon: Download,
              run: onExportBackup,
            },
          ],
    [isDark, onCreateBoard, onExportBackup, onOpenSaveModal, onOpenTasks, onToggleTheme, trimmed],
  )

  const flatEntries = useMemo<PaletteEntry[]>(() => {
    const entries: PaletteEntry[] = []
    if (trimmed.length >= 2 && suggestedBoard && /^https?:\/\//i.test(trimmed)) {
      entries.push({ kind: 'quick-save', text: trimmed, board: suggestedBoard })
    }
    for (const board of results.boards) {
      entries.push({ kind: 'board', board })
    }
    for (const item of results.items) {
      entries.push({ kind: 'item', item, board: boardMap.get(item.boardId) })
    }
    if (trimmed.length >= 2 && suggestedBoard && !/^https?:\/\//i.test(trimmed)) {
      entries.push({ kind: 'quick-save', text: trimmed, board: suggestedBoard })
    }
    for (const action of quickActions) {
      entries.push(action)
    }
    return entries
  }, [boardMap, quickActions, results, suggestedBoard, trimmed])

  const [selection, setSelection] = useState<{ query: string; index: number }>({
    query: '',
    index: 0,
  })
  const activeIndex =
    selection.query === query && selection.index < flatEntries.length ? selection.index : 0
  const setActiveIndex = (updater: number | ((prev: number) => number)) => {
    setSelection((prev) => {
      const current = prev.query === query && prev.index < flatEntries.length ? prev.index : 0
      const next = typeof updater === 'function' ? updater(current) : updater
      return { query, index: next }
    })
  }

  useEffect(() => {
    if (!open) return
    const timer = window.setTimeout(() => inputRef.current?.focus(), 20)
    return () => window.clearTimeout(timer)
  }, [open])

  if (!open) return null

  const triggerEntry = (index: number) => {
    const entry = flatEntries[index]
    if (!entry) return
    if (entry.kind === 'board') {
      onSelectBoard(entry.board)
    } else if (entry.kind === 'item') {
      onSelectItem(entry.item, entry.board)
    } else if (entry.kind === 'quick-save') {
      onQuickSaveText(entry.board.id, entry.text)
      onQueryChange('')
    } else {
      entry.run()
    }
    onClose()
  }

  const detectedSaveType = trimmed ? detectTextPayload(trimmed).type : null

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[11vh]"
      role="dialog"
      aria-modal="true"
      aria-label="ค้นหาด่วนและคำสั่ง Pinora"
    >
      <div
        className="animate-fade-in fixed inset-0 bg-[#120d21]/35 backdrop-blur-xs dark:bg-black/68"
        onClick={onClose}
      />

      <div className="glass-panel-strong animate-modal-pop relative z-10 w-full max-w-xl overflow-hidden rounded-[26px]">
        {/* Search Input */}
        <div className="flex items-center gap-3 border-b border-line px-4 py-3.5">
          <Search className="h-5 w-5 shrink-0 text-brand-ink" />
          <input
            ref={inputRef}
            id="command-palette-input"
            type="text"
            value={query}
            onChange={(event) => onQueryChange(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') {
                event.preventDefault()
                setActiveIndex((prev) =>
                  flatEntries.length ? (prev + 1) % flatEntries.length : 0,
                )
              } else if (event.key === 'ArrowUp') {
                event.preventDefault()
                setActiveIndex((prev) =>
                  flatEntries.length ? (prev - 1 + flatEntries.length) % flatEntries.length : 0,
                )
              } else if (event.key === 'Enter' && flatEntries.length > 0) {
                event.preventDefault()
                triggerEntry(activeIndex)
              } else if (event.key === 'Escape') {
                onClose()
              }
            }}
            placeholder="ค้นหาบอร์ด ลิงก์ โน้ต #แท็ก หรือวางลิงก์เพื่อบันทึกทันที..."
            className="ring-focus-only flex-1 bg-transparent text-[15px] text-ink placeholder:text-ink-muted focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => onQueryChange('')}
              className="rounded-lg p-1 text-ink-muted hover:bg-brand-soft hover:text-ink cursor-pointer"
              aria-label="ล้างคำค้นหา"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <kbd className="hidden rounded-lg border border-line bg-brand-mist px-1.5 py-0.5 text-[11px] font-medium text-ink-muted sm:inline-block">
            ESC
          </kbd>
        </div>

        {/* Results */}
        <div className="max-h-[60vh] overflow-y-auto p-2.5">
          {flatEntries.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm font-semibold text-ink">ไม่พบผลลัพธ์สำหรับ "{query}"</p>
              <p className="mt-1 text-xs text-ink-muted">ลองค้นด้วยชื่อบอร์ด ชื่อไฟล์ โดเมน หรือ #แท็ก</p>
            </div>
          ) : (
            <div className="space-y-1">
              {flatEntries.map((entry, idx) => {
                const selected = idx === activeIndex
                const prevKind = idx > 0 ? flatEntries[idx - 1].kind : null
                const showHeading = entry.kind !== prevKind

                const headingLabel =
                  entry.kind === 'quick-save'
                    ? 'บันทึกด่วน'
                    : entry.kind === 'board'
                      ? trimmed
                        ? 'Boards'
                        : 'บอร์ดล่าสุด'
                      : entry.kind === 'item'
                        ? trimmed
                          ? 'Items & Tasks'
                          : 'บันทึกล่าสุด'
                        : 'คำสั่งลัด'

                if (entry.kind === 'quick-save') {
                  return (
                    <div key="quick-save-entry" className={idx > 0 ? 'pt-2' : ''}>
                      {showHeading && (
                        <p className="px-2.5 pb-1 text-[10.5px] font-bold uppercase tracking-wider text-ink-muted">
                          {headingLabel}
                        </p>
                      )}
                      <button
                        type="button"
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => triggerEntry(idx)}
                        className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer ${
                          selected ? 'bg-brand-soft text-brand-ink' : 'text-ink hover:bg-brand-mist'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-3">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand text-white shadow-xs">
                            <Sparkles className="h-4 w-4" />
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-semibold">
                              บันทึก "{entry.text}"
                            </span>
                            <span className="block truncate text-xs text-ink-muted">
                              {detectedSaveType ? ITEM_TYPE_META[detectedSaveType].labelTh : 'รายการใหม่'} →{' '}
                              {entry.board.title}
                            </span>
                          </span>
                        </span>
                        <ArrowRight className="h-4 w-4 shrink-0 opacity-70" />
                      </button>
                    </div>
                  )
                }

                if (entry.kind === 'board') {
                  const thumb = resolveAssetUrl(entry.board.coverImages[0])
                  return (
                    <div key={entry.board.id} className={showHeading && idx > 0 ? 'pt-2' : ''}>
                      {showHeading && (
                        <p className="px-2.5 pb-1 text-[10.5px] font-bold uppercase tracking-wider text-ink-muted">
                          {headingLabel}
                        </p>
                      )}
                      <button
                        type="button"
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => triggerEntry(idx)}
                        className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors cursor-pointer ${
                          selected ? 'bg-brand-soft text-brand-ink' : 'text-ink hover:bg-brand-mist'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-3">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-brand-mist text-brand-ink shadow-xs ring-1 ring-black/5 dark:ring-white/10">
                            {thumb ? (
                              <img src={thumb} alt="" className="h-full w-full object-cover" />
                            ) : (
                              <LayoutGrid className="h-4 w-4" />
                            )}
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-semibold">
                              {entry.board.title}
                            </span>
                            <span className="block truncate text-xs text-ink-muted">
                              {entry.board.subtitle || entry.board.category}
                            </span>
                          </span>
                        </span>
                        <ArrowRight className="h-4 w-4 shrink-0 opacity-55" />
                      </button>
                    </div>
                  )
                }

                if (entry.kind === 'item') {
                  const Icon = ITEM_ICONS[entry.item.type]
                  const thumb = resolveAssetUrl(entry.item.thumbnailUrl)
                  return (
                    <div key={entry.item.id} className={showHeading && idx > 0 ? 'pt-2' : ''}>
                      {showHeading && (
                        <p className="px-2.5 pb-1 text-[10.5px] font-bold uppercase tracking-wider text-ink-muted">
                          {headingLabel}
                        </p>
                      )}
                      <button
                        type="button"
                        onMouseEnter={() => setActiveIndex(idx)}
                        onClick={() => triggerEntry(idx)}
                        className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors cursor-pointer ${
                          selected ? 'bg-brand-soft text-brand-ink' : 'text-ink hover:bg-brand-mist'
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-3">
                          <span className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-brand-mist text-ink-secondary shadow-xs ring-1 ring-black/5 dark:ring-white/10">
                            {thumb ? (
                              <img src={thumb} alt="" className="h-full w-full object-cover" />
                            ) : (
                              <Icon className="h-4 w-4 text-brand-ink" />
                            )}
                          </span>
                          <span className="min-w-0">
                            <span className="block truncate text-sm font-medium">
                              {entry.item.title}
                            </span>
                            <span className="block truncate text-xs text-ink-muted">
                              {ITEM_TYPE_META[entry.item.type].labelTh}
                              {entry.board ? ` • ${entry.board.title}` : ''}
                              {entry.item.domain ? ` • ${entry.item.domain}` : ''}
                            </span>
                          </span>
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 opacity-50" />
                      </button>
                    </div>
                  )
                }

                const ActionIcon = entry.icon
                return (
                  <div key={entry.id} className={showHeading && idx > 0 ? 'pt-2' : ''}>
                    {showHeading && (
                      <p className="px-2.5 pb-1 text-[10.5px] font-bold uppercase tracking-wider text-ink-muted">
                        {headingLabel}
                      </p>
                    )}
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => triggerEntry(idx)}
                      className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2 text-left transition-colors cursor-pointer ${
                        selected ? 'bg-brand-soft text-brand-ink' : 'text-ink hover:bg-brand-mist'
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-brand-mist text-brand-ink">
                          <ActionIcon className="h-4 w-4" />
                        </span>
                        <span className="truncate text-sm font-medium">{entry.label}</span>
                      </span>
                      <span className="shrink-0 text-xs text-ink-muted">{entry.hint}</span>
                    </button>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* Footer hints */}
        <div className="flex items-center justify-between border-t border-line bg-brand-mist px-4 py-2 text-[11px] text-ink-muted">
          <span>↑ ↓ เลือก • Enter เปิดหรือบันทึก</span>
          <span>Real-time Command</span>
        </div>
      </div>
    </div>
  )
}
