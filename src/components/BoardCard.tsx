import {
  Archive,
  Check,
  ChevronDown,
  ChevronUp,
  FolderOpen,
  MoreHorizontal,
  Pencil,
  Pin,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react'
import { useEffect, useRef, useState, type DragEvent } from 'react'
import { BOARD_ACCENTS } from '../data/assets'
import type { Board } from '../types/pinora'
import type { BoardStats } from '../utils/boardMetrics'
import { detectFilePayload, detectTextPayload, formatRelativeTime } from '../utils/contentDetector'
import { BoardCollage } from './BoardCollage'

interface BoardCardProps {
  board: Board
  stats: BoardStats
  previewImages: string[]
  onOpen: (board: Board) => void
  onEdit: (board: Board) => void
  onTogglePin: (board: Board) => void
  onQuickAddItem: (board: Board) => void
  onDropPayload: (
    board: Board,
    payload: Awaited<ReturnType<typeof detectFilePayload>>,
  ) => void
  onArchive: (board: Board) => void
  onRestore: (board: Board) => void
  onTrash: (board: Board) => void
  onDeleteForever: (board: Board) => void
  onToggleTask: (taskId: string) => void
  onInlineAddTask: (board: Board, title: string) => void
  onError: (message: string) => void
}

const COLLAPSED_TASK_LIMIT = 3

export function BoardCard({
  board,
  stats,
  previewImages,
  onOpen,
  onEdit,
  onTogglePin,
  onQuickAddItem,
  onDropPayload,
  onArchive,
  onRestore,
  onTrash,
  onDeleteForever,
  onToggleTask,
  onInlineAddTask,
  onError,
}: BoardCardProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [addingTask, setAddingTask] = useState(false)
  const [newTaskTitle, setNewTaskTitle] = useState('')
  const [expandedTasks, setExpandedTasks] = useState(false)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [isDragOver, setIsDragOver] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)
  const cancelTaskRef = useRef(false)
  const dragDepthRef = useRef(0)
  const accent = BOARD_ACCENTS[board.accent] ?? BOARD_ACCENTS.violet

  useEffect(() => {
    if (!menuOpen) return
    const handleOutside = (event: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setMenuOpen(false)
      }
    }
    document.addEventListener('mousedown', handleOutside)
    return () => document.removeEventListener('mousedown', handleOutside)
  }, [menuOpen])

  const submitTask = () => {
    if (cancelTaskRef.current) {
      cancelTaskRef.current = false
      return
    }
    const trimmed = newTaskTitle.trim()
    if (!trimmed) {
      setAddingTask(false)
      return
    }
    onInlineAddTask(board, trimmed)
    setNewTaskTitle('')
    setAddingTask(false)
  }

  const handleDragEnter = (event: DragEvent<HTMLElement>) => {
    if (board.status !== 'active') return
    event.preventDefault()
    event.stopPropagation()
    dragDepthRef.current += 1
    setIsDragOver(true)
  }

  const handleDragLeave = (event: DragEvent<HTMLElement>) => {
    if (board.status !== 'active') return
    event.preventDefault()
    event.stopPropagation()
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1)
    if (dragDepthRef.current === 0) setIsDragOver(false)
  }

  const handleDrop = async (event: DragEvent<HTMLElement>) => {
    if (board.status !== 'active') return
    event.preventDefault()
    event.stopPropagation()
    dragDepthRef.current = 0
    setIsDragOver(false)

    const files = Array.from(event.dataTransfer.files ?? [])
    if (files.length > 0) {
      try {
        for (const file of files.slice(0, 5)) {
          const payload = await detectFilePayload(file)
          onDropPayload(board, payload)
        }
      } catch (err) {
        onError(err instanceof Error ? err.message : 'ไม่สามารถอ่านไฟล์ได้')
      }
      return
    }

    const droppedText =
      event.dataTransfer.getData('text/uri-list') || event.dataTransfer.getData('text/plain')
    if (droppedText.trim()) {
      onDropPayload(board, detectTextPayload(droppedText))
    }
  }

  const visibleTasks = expandedTasks
    ? stats.tasks
    : stats.tasks.slice(0, COLLAPSED_TASK_LIMIT)
  const hiddenCount = Math.max(0, stats.tasks.length - COLLAPSED_TASK_LIMIT)
  const isComplete = stats.tasks.length > 0 && stats.progressPercent === 100

  return (
    <article
      data-board-dropzone="true"
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={(event) => {
        if (board.status !== 'active') return
        event.preventDefault()
        event.stopPropagation()
      }}
      onDrop={(event) => void handleDrop(event)}
      className={`glass-card group/card animate-fade-up relative flex flex-col gap-3 rounded-[26px] p-3 ${
        menuOpen ? 'z-20' : ''
      }`}
    >
      {/* Direct drag-and-drop highlight overlay */}
      {isDragOver && (
        <div className="pointer-events-none absolute inset-1.5 z-30 flex flex-col items-center justify-center rounded-[22px] border-2 border-dashed border-brand bg-white/92 text-center backdrop-blur-md dark:bg-[#171226]/92">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-brand-soft text-brand-ink">
            <Upload className="h-5 w-5" />
          </div>
          <p className="mt-2 px-4 text-sm font-bold text-ink">วางลงใน "{board.title}"</p>
        </div>
      )}

      {/* Visual Collage + Minimal Floating Overlay Controls */}
      <div className="relative">
        <button
          type="button"
          onClick={() => onOpen(board)}
          className="group/cover relative block w-full overflow-hidden rounded-[20px] text-left cursor-pointer"
          aria-label={`เปิดดูบอร์ด ${board.title}`}
        >
          <BoardCollage title={board.title} images={previewImages} layout={board.layout} />
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/35 to-transparent"
          />
          <span className="absolute bottom-2.5 left-2.5 inline-flex items-center gap-1.5 rounded-full bg-white/88 px-2.5 py-1 text-[11px] font-semibold text-[#18122b] shadow-xs backdrop-blur-md tabular-nums dark:bg-[#141022]/82 dark:text-white dark:ring-1 dark:ring-white/15">
            {board.pinned && <Pin className="h-3 w-3 fill-brand text-brand dark:fill-violet-400 dark:text-violet-400" />}
            <span>{stats.totalItems} ไอเทม</span>
          </span>
          {board.status !== 'active' && (
            <span
              className={`absolute left-2.5 top-2.5 rounded-full px-2.5 py-1 text-[11px] font-semibold backdrop-blur-md ${
                board.status === 'archived'
                  ? 'bg-white/90 text-[#534a6b] dark:bg-[#141022]/85 dark:text-violet-100'
                  : 'bg-rose-500/92 text-white'
              }`}
            >
              {board.status === 'archived' ? 'Archived' : 'In Trash'}
            </span>
          )}
        </button>

        {/* Top-right floating actions */}
        <div
          className={`absolute right-2 top-2 z-10 flex items-center gap-1 transition-opacity duration-200 ${
            menuOpen
              ? 'opacity-100'
              : 'opacity-100 sm:opacity-0 sm:group-hover/card:opacity-100 sm:focus-within:opacity-100'
          }`}
        >
          {board.status === 'active' && (
            <>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation()
                  onTogglePin(board)
                }}
                title={board.pinned ? 'เลิกปักหมุด' : 'ปักหมุดบอร์ด'}
                aria-label={board.pinned ? `เลิกปักหมุด ${board.title}` : `ปักหมุด ${board.title}`}
                aria-pressed={Boolean(board.pinned)}
                className={`inline-flex h-8 w-8 items-center justify-center rounded-full shadow-xs backdrop-blur-md transition-all cursor-pointer ${
                  board.pinned
                    ? 'bg-white/95 text-brand dark:bg-[#171226]/90 dark:text-violet-300 dark:ring-1 dark:ring-white/15'
                    : 'bg-white/85 text-[#534a6b] hover:bg-white hover:text-brand dark:bg-[#171226]/80 dark:text-violet-100 dark:ring-1 dark:ring-white/15 dark:hover:bg-[#1f1933]'
                }`}
              >
                <Pin className={`h-3.5 w-3.5 ${board.pinned ? 'fill-current' : ''}`} />
              </button>
              <button
                type="button"
                onClick={(event) => {
                  event.stopPropagation()
                  onQuickAddItem(board)
                }}
                title="เพิ่มการ์ดลงในบอร์ดนี้"
                aria-label={`เพิ่มการ์ดลงใน ${board.title}`}
                className="hidden h-8 w-8 items-center justify-center rounded-full bg-white/85 text-[#534a6b] shadow-xs backdrop-blur-md transition-all hover:bg-white hover:text-brand dark:bg-[#171226]/80 dark:text-violet-100 dark:ring-1 dark:ring-white/15 dark:hover:bg-[#1f1933] sm:inline-flex cursor-pointer"
              >
                <Plus className="h-4 w-4 stroke-[2.25]" />
              </button>
            </>
          )}

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={(event) => {
                event.stopPropagation()
                setMenuOpen((prev) => !prev)
              }}
              className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/88 text-[#534a6b] shadow-xs backdrop-blur-md transition-all hover:bg-white hover:text-[#18122b] dark:bg-[#171226]/80 dark:text-violet-100 dark:ring-1 dark:ring-white/15 dark:hover:bg-[#1f1933] cursor-pointer"
              aria-label={`ตัวเลือกสำหรับบอร์ด ${board.title}`}
              aria-expanded={menuOpen}
            >
              <MoreHorizontal className="h-4 w-4" />
            </button>

            {menuOpen && (
              <div
                role="menu"
                className="glass-panel-strong animate-modal-pop absolute right-0 top-9 z-30 w-48 rounded-2xl p-1.5 text-[13px]"
              >
                <button
                  type="button"
                  role="menuitem"
                  onClick={() => {
                    setMenuOpen(false)
                    onOpen(board)
                  }}
                  className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left font-medium text-ink-secondary transition-colors hover:bg-brand-mist hover:text-ink cursor-pointer"
                >
                  <FolderOpen className="h-4 w-4 text-ink-muted" />
                  <span>เปิดดูบอร์ด</span>
                </button>
                {board.status === 'active' && (
                  <>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false)
                        onQuickAddItem(board)
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left font-medium text-ink-secondary transition-colors hover:bg-brand-mist hover:text-ink cursor-pointer"
                    >
                      <Plus className="h-4 w-4 text-brand-ink" />
                      <span>เพิ่มการ์ดใหม่</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false)
                        onEdit(board)
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left font-medium text-ink-secondary transition-colors hover:bg-brand-mist hover:text-ink cursor-pointer"
                    >
                      <Pencil className="h-4 w-4 text-ink-muted" />
                      <span>แก้ไขบอร์ด</span>
                    </button>
                    <div className="my-1 h-px bg-line" />
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false)
                        onArchive(board)
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left font-medium text-ink-secondary transition-colors hover:bg-brand-mist hover:text-ink cursor-pointer"
                    >
                      <Archive className="h-4 w-4 text-ink-muted" />
                      <span>เก็บเข้า Archive</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false)
                        onTrash(board)
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left font-medium text-rose-600 transition-colors hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/15 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                      <span>ย้ายไป Trash</span>
                    </button>
                  </>
                )}
                {board.status === 'archived' && (
                  <>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false)
                        onRestore(board)
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left font-medium text-brand-ink transition-colors hover:bg-brand-mist cursor-pointer"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>กู้คืนบอร์ด</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false)
                        onTrash(board)
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left font-medium text-rose-600 transition-colors hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/15 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                      <span>ย้ายไป Trash</span>
                    </button>
                  </>
                )}
                {board.status === 'trashed' && (
                  <>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false)
                        onRestore(board)
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left font-medium text-brand-ink transition-colors hover:bg-brand-mist cursor-pointer"
                    >
                      <RotateCcw className="h-4 w-4" />
                      <span>กู้คืนบอร์ด</span>
                    </button>
                    <button
                      type="button"
                      role="menuitem"
                      onClick={() => {
                        setMenuOpen(false)
                        setConfirmDelete(true)
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left font-medium text-rose-600 transition-colors hover:bg-rose-50 dark:text-rose-400 dark:hover:bg-rose-500/15 cursor-pointer"
                    >
                      <Trash2 className="h-4 w-4" />
                      <span>ลบถาวร</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Calm, Spacious Card Body */}
      <div className="flex flex-col gap-2.5 px-1.5 pb-1">
        {/* Category eyebrow + relative time */}
        <div className="flex items-center justify-between gap-2 text-[11.5px]">
          <span className={`inline-flex items-center gap-1.5 font-semibold ${accent.badgeText}`}>
            <span className={`h-1.5 w-1.5 rounded-full ${accent.dot}`} />
            <span>{board.category}</span>
          </span>
          <span className="text-ink-muted">{formatRelativeTime(board.updatedAt)}</span>
        </div>

        {/* Title & crisp single-line subtitle */}
        <button
          type="button"
          onClick={() => onOpen(board)}
          className="group/title text-left cursor-pointer"
        >
          <h2 className="text-[17.5px] font-bold tracking-[-0.02em] text-ink transition-colors group-hover/title:text-brand-ink leading-snug">
            {board.title}
          </h2>
          {board.subtitle && (
            <p className="mt-0.5 truncate text-[13px] text-ink-secondary">{board.subtitle}</p>
          )}
        </button>

        {/* Active Board: Progress + Interactive Checklist */}
        {board.status === 'active' ? (
          <div className="mt-0.5 space-y-2 border-t border-line pt-2.5">
            {stats.tasks.length > 0 && (
              <div className="flex items-center gap-2.5">
                <div
                  className="progress-track h-[5px] flex-1"
                  role="progressbar"
                  aria-label={`ความคืบหน้า ${board.title}`}
                  aria-valuenow={stats.progressPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="progress-fill h-full"
                    data-complete={isComplete ? 'true' : 'false'}
                    style={{ width: `${stats.progressPercent}%` }}
                  />
                </div>
                <span
                  className={`shrink-0 text-[11.5px] font-semibold tabular-nums ${
                    isComplete ? 'text-emerald-600 dark:text-emerald-400' : 'text-ink-muted'
                  }`}
                >
                  {stats.completedTasks}/{stats.tasks.length} · {stats.progressPercent}%
                </span>
              </div>
            )}

            {/* Checklist items */}
            <div className="space-y-0.5">
              {visibleTasks.map((task) => {
                const done = Boolean(task.completed)
                return (
                  <button
                    key={task.id}
                    type="button"
                    role="checkbox"
                    aria-checked={done}
                    onClick={() => onToggleTask(task.id)}
                    className="group/task flex w-full items-start gap-2.5 rounded-xl px-1.5 py-1.5 text-left transition-colors hover:bg-brand-mist cursor-pointer"
                  >
                    <span
                      className={`mt-0.5 inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border transition-all ${
                        done
                          ? 'animate-check-pop border-brand bg-brand text-white'
                          : 'border-violet-300 bg-white group-hover/task:border-brand dark:border-white/25 dark:bg-white/[0.04]'
                      }`}
                    >
                      {done && <Check className="h-2.5 w-2.5 stroke-[3.2]" />}
                    </span>
                    <span
                      className={`text-[13px] leading-snug transition-colors ${
                        done ? 'text-ink-muted line-through' : 'text-ink'
                      }`}
                    >
                      {task.title}
                    </span>
                  </button>
                )
              })}

              {/* Expand / Add task inline row */}
              {addingTask ? (
                <div className="pt-1">
                  <input
                    type="text"
                    autoFocus
                    value={newTaskTitle}
                    onChange={(event) => setNewTaskTitle(event.target.value)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter') {
                        event.preventDefault()
                        submitTask()
                        cancelTaskRef.current = true
                      } else if (event.key === 'Escape') {
                        event.stopPropagation()
                        cancelTaskRef.current = true
                        setAddingTask(false)
                        setNewTaskTitle('')
                      }
                    }}
                    onBlur={submitTask}
                    placeholder="พิมพ์งานใหม่แล้วกด Enter..."
                    className="h-8 w-full rounded-xl bg-white px-2.5 text-xs text-ink placeholder:text-ink-muted shadow-[inset_0_0_0_1.5px_rgba(124,58,237,0.4)] focus:outline-none dark:bg-white/[0.07]"
                  />
                </div>
              ) : (
                <div className="flex items-center justify-between pt-0.5">
                  <button
                    type="button"
                    onClick={() => {
                      cancelTaskRef.current = false
                      setAddingTask(true)
                    }}
                    className="inline-flex items-center gap-1 rounded-lg px-1.5 py-1 text-[12px] font-medium text-ink-muted transition-colors hover:bg-brand-mist hover:text-brand-ink cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>เพิ่มงาน</span>
                  </button>

                  {hiddenCount > 0 && (
                    <button
                      type="button"
                      onClick={() => setExpandedTasks((prev) => !prev)}
                      className="inline-flex items-center gap-0.5 rounded-lg px-1.5 py-1 text-[11.5px] font-medium text-ink-muted transition-colors hover:text-brand-ink cursor-pointer"
                    >
                      <span>{expandedTasks ? 'ย่อลง' : `อีก ${hiddenCount} งาน`}</span>
                      {expandedTasks ? (
                        <ChevronUp className="h-3 w-3" />
                      ) : (
                        <ChevronDown className="h-3 w-3" />
                      )}
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2 border-t border-line pt-3">
            {!confirmDelete ? (
              <>
                <button
                  type="button"
                  onClick={() => onRestore(board)}
                  className="btn-glass inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl py-2 text-xs font-semibold text-brand-ink cursor-pointer"
                >
                  <RotateCcw className="h-3.5 w-3.5" />
                  <span>กู้คืนบอร์ด</span>
                </button>
                {board.status === 'trashed' && (
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(true)}
                    className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-600 shadow-[inset_0_0_0_1px_rgba(225,29,72,0.18)] transition-colors hover:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>ลบถาวร</span>
                  </button>
                )}
              </>
            ) : (
              <div className="flex w-full items-center justify-between gap-2 rounded-xl bg-rose-50 px-3 py-2 dark:bg-rose-500/15">
                <span className="text-xs font-medium text-rose-700 dark:text-rose-200">ยืนยันลบถาวร?</span>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => onDeleteForever(board)}
                    className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
                  >
                    ลบเลย
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmDelete(false)}
                    className="rounded-lg px-2 py-1 text-xs font-medium text-ink-secondary hover:bg-white dark:hover:bg-white/10 cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </article>
  )
}
