import {
  Archive,
  Check,
  CheckCircle2,
  Pencil,
  Pin,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import { useMemo, useRef, useState, type DragEvent } from 'react'
import { BOARD_ACCENTS, resolveAssetUrl } from '../data/assets'
import type { Board, ItemFilter, PinItem } from '../types/pinora'
import { getBoardStats } from '../utils/boardMetrics'
import { detectFilePayload, detectTextPayload, ITEM_TYPE_META } from '../utils/contentDetector'
import { ItemCard } from './ItemCard'

interface BoardDetailModalProps {
  board: Board | null
  allBoards: Board[]
  items: PinItem[]
  onClose: () => void
  onEditBoard: (board: Board) => void
  onTogglePin: (board: Board) => void
  onArchiveBoard: (board: Board) => void
  onRestoreBoard: (board: Board) => void
  onTrashBoard: (board: Board) => void
  onOpenAddItem: (board: Board, type?: Exclude<ItemFilter, 'all'>) => void
  onEditItem: (item: PinItem) => void
  onMoveItem: (item: PinItem, targetBoard: Board) => void
  onQuickSave: (
    boardId: string,
    payload: Awaited<ReturnType<typeof detectFilePayload>>,
  ) => void
  onToggleTask: (taskId: string) => void
  onDeleteItem: (item: PinItem) => void
  onPreviewImage: (item: PinItem, scopeItems: PinItem[]) => void
  onError: (message: string) => void
}

const FILTER_TABS: Array<{ id: ItemFilter; label: string }> = [
  { id: 'all', label: 'ทั้งหมด' },
  { id: 'image', label: 'รูปภาพ' },
  { id: 'video', label: 'วิดีโอ' },
  { id: 'file', label: 'ไฟล์' },
  { id: 'link', label: 'ลิงก์' },
  { id: 'note', label: 'โน้ต' },
  { id: 'task', label: 'งาน' },
]

export function BoardDetailModal({ board, ...props }: BoardDetailModalProps) {
  if (!board) return null
  return <BoardDetailModalContent key={board.id} board={board} {...props} />
}

function BoardDetailModalContent({
  board,
  allBoards,
  items,
  onClose,
  onEditBoard,
  onTogglePin,
  onArchiveBoard,
  onRestoreBoard,
  onTrashBoard,
  onOpenAddItem,
  onEditItem,
  onMoveItem,
  onQuickSave,
  onToggleTask,
  onDeleteItem,
  onPreviewImage,
  onError,
}: Omit<BoardDetailModalProps, 'board'> & { board: Board }) {
  const [filter, setFilter] = useState<ItemFilter>('all')
  const [quickInput, setQuickInput] = useState('')
  const [newTaskText, setNewTaskText] = useState('')
  const [isDragging, setIsDragging] = useState(false)
  const dragDepthRef = useRef(0)

  const boardItems = useMemo(
    () => items.filter((item) => item.boardId === board.id),
    [board.id, items],
  )

  const visualItems = useMemo(
    () => boardItems.filter((item) => item.type !== 'task'),
    [boardItems],
  )

  const taskItems = useMemo(
    () => boardItems.filter((item) => item.type === 'task'),
    [boardItems],
  )

  const filteredItems = useMemo(() => {
    if (filter === 'all') return visualItems
    return boardItems.filter((item) => item.type === filter)
  }, [boardItems, filter, visualItems])

  // Split visual items cleanly into 2 balanced columns for desktop studio view
  const twoColMasonry = useMemo(() => {
    const left: PinItem[] = []
    const right: PinItem[] = []
    filteredItems.forEach((item, idx) => {
      if (idx % 2 === 0) left.push(item)
      else right.push(item)
    })
    return [left, right]
  }, [filteredItems])

  const stats = getBoardStats(board.id, items)
  const accent = BOARD_ACCENTS[board.accent] ?? BOARD_ACCENTS.violet
  const heroCover = resolveAssetUrl(board.coverImages[0])
  const previewType = quickInput.trim() ? detectTextPayload(quickInput).type : null
  const isComplete = stats.tasks.length > 0 && stats.progressPercent === 100

  const handleDragEnter = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    event.stopPropagation()
    if (board.status !== 'active') return
    dragDepthRef.current += 1
    setIsDragging(true)
  }

  const handleDragLeave = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    event.stopPropagation()
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1)
    if (dragDepthRef.current === 0) setIsDragging(false)
  }

  const handleDrop = async (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    event.stopPropagation()
    dragDepthRef.current = 0
    setIsDragging(false)
    if (board.status !== 'active') return

    const files = Array.from(event.dataTransfer.files)
    if (files.length > 0) {
      try {
        for (const file of files.slice(0, 5)) {
          const payload = await detectFilePayload(file)
          onQuickSave(board.id, payload)
        }
      } catch (err) {
        onError(err instanceof Error ? err.message : 'ไม่สามารถอ่านไฟล์ได้')
      }
      return
    }

    const text =
      event.dataTransfer.getData('text/uri-list') || event.dataTransfer.getData('text/plain')
    if (text.trim()) {
      onQuickSave(board.id, detectTextPayload(text))
    }
  }

  const handleQuickSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    const trimmed = quickInput.trim()
    if (!trimmed) return
    onQuickSave(board.id, detectTextPayload(trimmed))
    setQuickInput('')
  }

  const handleAddChecklistTask = (event: React.FormEvent) => {
    event.preventDefault()
    const trimmed = newTaskText.trim()
    if (!trimmed) return
    onQuickSave(board.id, {
      type: 'task',
      title: trimmed,
      completed: false,
      sizeMb: 0.05,
    })
    setNewTaskText('')
  }

  const renderChecklistPanel = (fullWidth = false) => (
    <aside
      className={`glass-card-static flex flex-col gap-3 rounded-[22px] p-4 ${
        fullWidth ? 'mx-auto w-full max-w-2xl' : 'w-full lg:sticky lg:top-0 lg:w-[292px] lg:shrink-0'
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-sm font-bold text-ink">
          เช็กลิสต์ ({stats.completedTasks}/{stats.tasks.length})
        </h3>
        {stats.tasks.length > 0 && (
          <span
            className={`text-xs font-bold tabular-nums ${
              isComplete ? 'text-emerald-600 dark:text-emerald-400' : 'text-brand-ink'
            }`}
          >
            {stats.progressPercent}%
          </span>
        )}
      </div>

      {stats.tasks.length > 0 && (
        <div className="progress-track h-1.5 w-full">
          <div
            className="progress-fill h-full"
            data-complete={isComplete ? 'true' : 'false'}
            style={{ width: `${stats.progressPercent}%` }}
          />
        </div>
      )}

      {board.status === 'active' && (
        <form onSubmit={handleAddChecklistTask} className="flex items-center gap-1.5">
          <input
            type="text"
            value={newTaskText}
            onChange={(event) => setNewTaskText(event.target.value)}
            placeholder="เพิ่มงานใหม่..."
            className="ring-focus-only h-9 min-w-0 flex-1 rounded-xl bg-brand-mist px-3 text-xs text-ink placeholder:text-ink-muted shadow-[inset_0_0_0_1px_rgba(124,58,237,0.1)] focus:bg-white focus:shadow-[inset_0_0_0_1.5px_rgba(124,58,237,0.4)] focus:outline-none dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)] dark:focus:bg-white/[0.09]"
          />
          <button
            type="submit"
            disabled={!newTaskText.trim()}
            aria-label="เพิ่มงานในเช็กลิสต์"
            className="btn-brand inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl cursor-pointer disabled:opacity-45"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
          </button>
        </form>
      )}

      {taskItems.length === 0 ? (
        <p className="rounded-2xl bg-brand-mist py-6 text-center text-xs text-ink-muted">
          ยังไม่มีงานในบอร์ดนี้
        </p>
      ) : (
        <div className="space-y-1">
          {taskItems.map((task) => {
            const done = Boolean(task.completed)
            return (
              <div
                key={task.id}
                className="group flex items-start gap-2 rounded-xl px-1.5 py-1.5 transition-colors hover:bg-brand-mist"
              >
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={done}
                  onClick={() => onToggleTask(task.id)}
                  className="flex min-w-0 flex-1 items-start gap-2.5 text-left cursor-pointer"
                >
                  <span
                    className={`mt-0.5 inline-flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border transition-all ${
                      done
                        ? 'animate-check-pop border-brand bg-brand text-white'
                        : 'border-violet-300 bg-white group-hover:border-brand dark:border-white/25 dark:bg-white/[0.04]'
                    }`}
                  >
                    {done && <Check className="h-2.5 w-2.5 stroke-[3.2]" />}
                  </span>
                  <span
                    className={`text-[13px] leading-snug ${
                      done ? 'text-ink-muted line-through' : 'text-ink'
                    }`}
                  >
                    {task.title}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteItem(task)}
                  aria-label={`ลบงาน ${task.title}`}
                  className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-ink-muted opacity-100 transition-opacity hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/20 dark:hover:text-rose-300 sm:opacity-0 sm:group-hover:opacity-100 cursor-pointer"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            )
          })}
          {isComplete && (
            <p className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-50/80 py-2 text-[11.5px] font-semibold text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              <span>ครบทุกงานแล้ว!</span>
            </p>
          )}
        </div>
      )}
    </aside>
  )

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5"
      role="dialog"
      aria-modal="true"
      aria-label={`รายละเอียดบอร์ด ${board.title}`}
    >
      <div
        className="animate-fade-in fixed inset-0 bg-[#120d21]/35 backdrop-blur-xs dark:bg-black/68"
        onClick={onClose}
      />

      <div
        onDragEnter={handleDragEnter}
        onDragLeave={handleDragLeave}
        onDragOver={(event) => {
          event.preventDefault()
          event.stopPropagation()
        }}
        onDrop={(event) => void handleDrop(event)}
        className="glass-panel-strong animate-modal-pop relative z-10 flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-[28px]"
      >
        {/* Drag overlay */}
        {isDragging && (
          <div className="absolute inset-3 z-30 flex flex-col items-center justify-center rounded-3xl border-2 border-dashed border-brand bg-white/94 backdrop-blur-md dark:bg-[#171226]/94">
            <Upload className="h-9 w-9 text-brand-ink" />
            <p className="mt-2 text-base font-bold text-ink">วางไฟล์ลงในบอร์ด "{board.title}"</p>
            <p className="text-xs text-ink-muted">รองรับรูปภาพ วิดีโอ เอกสาร ลิงก์ และข้อความ</p>
          </div>
        )}

        {/* Header Banner — shrink-0 prevents clipping when item list scrolls */}
        <div className="relative shrink-0 overflow-hidden border-b border-line px-5 py-4 sm:px-7 sm:py-5">
          {heroCover && (
            <div className="pointer-events-none absolute inset-0">
              <img
                src={heroCover}
                alt=""
                className="h-full w-full object-cover opacity-20 dark:opacity-25 dark:brightness-75"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-white/96 via-white/90 to-white/75 dark:from-[#161223]/97 dark:via-[#161223]/92 dark:to-[#191429]/82" />
            </div>
          )}

          <div className="relative z-10 flex flex-col gap-3.5">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold ${accent.badgeBg} ${accent.badgeText}`}
                  >
                    <span className={`h-1.5 w-1.5 rounded-full ${accent.dot}`} />
                    {board.category}
                  </span>
                  <span className="text-xs font-medium text-ink-muted tabular-nums">
                    {stats.totalItems} ไอเทม
                  </span>
                  {board.status !== 'active' && (
                    <span className="rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-600 dark:bg-rose-500/20 dark:text-rose-300">
                      {board.status === 'archived' ? 'Archived' : 'In Trash'}
                    </span>
                  )}
                </div>
                <h2 className="mt-1.5 text-xl font-bold tracking-tight text-ink sm:text-2xl">
                  {board.title}
                </h2>
                {board.subtitle && (
                  <p className="mt-0.5 text-[13.5px] text-ink-secondary">{board.subtitle}</p>
                )}
              </div>

              <div className="flex shrink-0 items-center gap-1.5">
                {board.status === 'active' ? (
                  <>
                    <button
                      type="button"
                      onClick={() => onTogglePin(board)}
                      className={`btn-glass inline-flex h-9 w-9 items-center justify-center rounded-xl cursor-pointer ${
                        board.pinned ? 'text-brand-ink' : 'text-ink-secondary'
                      }`}
                      title={board.pinned ? 'เลิกปักหมุด' : 'ปักหมุดบอร์ด'}
                      aria-label={board.pinned ? 'เลิกปักหมุดบอร์ด' : 'ปักหมุดบอร์ด'}
                    >
                      <Pin className={`h-4 w-4 ${board.pinned ? 'fill-current' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => onEditBoard(board)}
                      className="btn-glass inline-flex h-9 w-9 items-center justify-center rounded-xl cursor-pointer"
                      title="แก้ไขบอร์ด"
                      aria-label="แก้ไขบอร์ด"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onArchiveBoard(board)
                        onClose()
                      }}
                      className="btn-glass hidden h-9 w-9 items-center justify-center rounded-xl sm:inline-flex cursor-pointer"
                      title="เก็บเข้า Archive"
                      aria-label="เก็บเข้า Archive"
                    >
                      <Archive className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onTrashBoard(board)
                        onClose()
                      }}
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-white/85 text-rose-600 shadow-[0_0_0_1px_rgba(225,29,72,0.16)] transition-colors hover:bg-rose-50 dark:bg-rose-500/12 dark:text-rose-400 dark:shadow-[0_0_0_1px_rgba(251,113,133,0.22)] dark:hover:bg-rose-500/22 cursor-pointer"
                      title="ย้ายไป Trash"
                      aria-label="ย้ายไป Trash"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => onRestoreBoard(board)}
                    className="btn-glass inline-flex h-9 items-center gap-1.5 rounded-xl px-3 text-xs font-semibold text-brand-ink cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>กู้คืน</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  className="btn-glass inline-flex h-9 w-9 items-center justify-center rounded-xl text-ink-secondary cursor-pointer"
                  aria-label="ปิดหน้าต่าง"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
            </div>

            {/* Quick inline add bar */}
            {board.status === 'active' && (
              <form
                onSubmit={handleQuickSubmit}
                className="flex flex-wrap items-center gap-2 sm:flex-nowrap"
              >
                <div className="relative min-w-[200px] flex-1">
                  <input
                    type="text"
                    value={quickInput}
                    onChange={(event) => setQuickInput(event.target.value)}
                    placeholder="วางลิงก์ โน้ต หรือ [ ] งานใหม่ลงในบอร์ดนี้ แล้วกด Enter..."
                    className="ring-focus-only h-10 w-full rounded-xl bg-white/95 pl-3.5 pr-16 text-[13.5px] text-ink placeholder:text-ink-muted shadow-[0_0_0_1px_rgba(124,58,237,0.14)] focus:shadow-[0_0_0_2px_rgba(124,58,237,0.38)] focus:outline-none dark:bg-white/[0.07] dark:shadow-[0_0_0_1px_rgba(255,255,255,0.1)] dark:focus:bg-white/[0.1]"
                  />
                  {previewType && (
                    <span
                      className={`pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded-full px-2 py-0.5 text-[10px] font-semibold ${ITEM_TYPE_META[previewType].chipBg} ${ITEM_TYPE_META[previewType].chipText}`}
                    >
                      {ITEM_TYPE_META[previewType].labelTh}
                    </span>
                  )}
                </div>
                <button
                  type="submit"
                  disabled={!quickInput.trim()}
                  className="btn-glass h-10 rounded-xl px-3.5 text-xs font-semibold cursor-pointer disabled:opacity-50"
                >
                  บันทึกด่วน
                </button>
                <button
                  type="button"
                  onClick={() => onOpenAddItem(board, filter === 'all' ? undefined : filter)}
                  className="btn-brand inline-flex h-10 items-center gap-1.5 rounded-xl px-4 text-xs font-semibold cursor-pointer"
                >
                  <Plus className="h-4 w-4 stroke-[2.5]" />
                  <span>เพิ่มการ์ด</span>
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Filter Tabs */}
        <div className="flex shrink-0 items-center gap-1.5 overflow-x-auto border-b border-line bg-brand-mist px-5 py-2.5 sm:px-7 no-scrollbar">
          {FILTER_TABS.map((tab) => {
            const count = tab.id === 'all' ? stats.totalItems : stats.counts[tab.id]
            const active = filter === tab.id
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilter(tab.id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold transition-all cursor-pointer ${
                  active
                    ? 'bg-brand text-white shadow-xs'
                    : 'bg-white/85 text-ink-secondary hover:bg-white hover:text-brand-ink dark:bg-white/[0.06] dark:hover:bg-white/[0.12]'
                }`}
              >
                <span>{tab.label}</span>
                <span className={`tabular-nums ${active ? 'text-violet-100' : 'text-ink-muted'}`}>
                  {count}
                </span>
              </button>
            )
          })}
        </div>

        {/* Studio Scroll Area */}
        <div className="min-h-0 flex-1 overflow-y-auto bg-brand-mist/50 p-4 sm:p-6 dark:bg-[#0e0b16]/45">
          {filter === 'task' ? (
            renderChecklistPanel(true)
          ) : filter === 'all' ? (
            <div className="flex flex-col items-start gap-5 lg:flex-row">
              {/* Left: 2-column Masonry visual items */}
              <div className="min-w-0 flex-1 w-full">
                {visualItems.length === 0 ? (
                  <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-violet-200 bg-white/70 py-14 text-center dark:border-white/12 dark:bg-white/[0.03]">
                    <p className="text-sm font-semibold text-ink">ยังไม่มีรูป ลิงก์ ไฟล์ หรือโน้ต</p>
                    <p className="mt-1 text-xs text-ink-muted">
                      ลากวางไฟล์เข้ามาในหน้าต่างนี้ หรือพิมพ์ด้านบนได้เลย
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2">
                    {twoColMasonry.map((col, idx) => (
                      <div key={idx} className="flex min-w-0 flex-col gap-4">
                        {col.map((item) => (
                          <ItemCard
                            key={item.id}
                            item={item}
                            allBoards={allBoards}
                            onToggleTask={onToggleTask}
                            onEdit={onEditItem}
                            onMove={onMoveItem}
                            onDelete={onDeleteItem}
                            onPreviewImage={(clicked) => onPreviewImage(clicked, boardItems)}
                          />
                        ))}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Right: Dedicated Checklist Panel */}
              {renderChecklistPanel(false)}
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-violet-200 bg-white/70 py-14 text-center dark:border-white/12 dark:bg-white/[0.03]">
              <p className="text-sm font-semibold text-ink">ยังไม่มีรายการในหมวดนี้</p>
              <p className="mt-1 text-xs text-ink-muted">
                ลากวางไฟล์เข้ามาในหน้าต่างนี้ หรือพิมพ์ลิงก์/โน้ตด้านบนได้เลย
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {filteredItems.map((item) => (
                <ItemCard
                  key={item.id}
                  item={item}
                  allBoards={allBoards}
                  onToggleTask={onToggleTask}
                  onEdit={onEditItem}
                  onMove={onMoveItem}
                  onDelete={onDeleteItem}
                  onPreviewImage={(clicked) => onPreviewImage(clicked, filteredItems)}
                />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
