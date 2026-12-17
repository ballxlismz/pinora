import { Check, CheckCircle2, ChevronDown, ChevronRight, Plus, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { BOARD_ACCENTS } from '../data/assets'
import type { Board, PinItem } from '../types/pinora'
import { formatRelativeTime } from '../utils/contentDetector'

interface TasksFocusViewProps {
  tasks: PinItem[]
  boards: Board[]
  boardMap: Map<string, Board>
  onToggleTask: (taskId: string) => void
  onDeleteTask: (task: PinItem) => void
  onAddTask: (boardId: string, title: string) => void
  onOpenBoard: (board: Board) => void
}

export function TasksFocusView({
  tasks,
  boards,
  boardMap,
  onToggleTask,
  onDeleteTask,
  onAddTask,
  onOpenBoard,
}: TasksFocusViewProps) {
  const [title, setTitle] = useState('')
  const [selectedBoardId, setSelectedBoardId] = useState(boards[0]?.id ?? '')
  const [showCompleted, setShowCompleted] = useState(true)

  const targetBoardId = boards.some((b) => b.id === selectedBoardId)
    ? selectedBoardId
    : (boards[0]?.id ?? '')

  const { pending, completed } = useMemo(() => {
    const todo: PinItem[] = []
    const done: PinItem[] = []
    for (const task of tasks) {
      if (task.completed) done.push(task)
      else todo.push(task)
    }
    return { pending: todo, completed: done }
  }, [tasks])

  const percent = tasks.length > 0 ? Math.round((completed.length / tasks.length) * 100) : 0

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    const trimmed = title.trim()
    if (!trimmed || !targetBoardId) return
    onAddTask(targetBoardId, trimmed)
    setTitle('')
  }

  const renderRow = (task: PinItem) => {
    const board = boardMap.get(task.boardId)
    const accent = board ? BOARD_ACCENTS[board.accent] ?? BOARD_ACCENTS.violet : BOARD_ACCENTS.violet
    const done = Boolean(task.completed)

    return (
      <div
        key={task.id}
        className="group flex items-center gap-3 rounded-2xl px-3 py-2.5 transition-colors hover:bg-brand-mist/85"
      >
        <button
          type="button"
          role="checkbox"
          aria-checked={done}
          onClick={() => onToggleTask(task.id)}
          className="flex min-w-0 flex-1 items-center gap-3 text-left cursor-pointer"
        >
          <span
            className={`inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border transition-all ${
              done
                ? 'animate-check-pop border-brand bg-brand text-white'
                : 'border-violet-300 bg-white group-hover:border-brand dark:border-white/25 dark:bg-white/[0.04]'
            }`}
          >
            {done && <Check className="h-3 w-3 stroke-[3]" />}
          </span>
          <span
            className={`min-w-0 flex-1 text-sm font-medium leading-snug ${
              done ? 'text-ink-muted line-through' : 'text-ink'
            }`}
          >
            {task.title}
          </span>
        </button>

        {board && (
          <button
            type="button"
            onClick={() => onOpenBoard(board)}
            className="hidden shrink-0 items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-ink-secondary shadow-xs ring-1 ring-violet-100 transition-colors hover:text-brand-ink dark:bg-white/[0.07] dark:ring-white/10 sm:inline-flex cursor-pointer"
          >
            <span className={`h-1.5 w-1.5 rounded-full ${accent.dot}`} />
            <span className="max-w-[130px] truncate">{board.title}</span>
          </button>
        )}

        <span className="hidden shrink-0 text-[11px] text-ink-muted md:inline">
          {formatRelativeTime(task.updatedAt)}
        </span>

        <button
          type="button"
          onClick={() => onDeleteTask(task)}
          aria-label={`ลบงาน ${task.title}`}
          className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-ink-muted opacity-100 transition-all hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-500/20 dark:hover:text-rose-300 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100 cursor-pointer"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      </div>
    )
  }

  return (
    <div className="mx-auto flex w-full max-w-3xl flex-col gap-5 animate-fade-up">
      {/* Inline quick-add task card */}
      <form
        onSubmit={handleSubmit}
        className="glass-capture flex flex-col gap-2 rounded-2xl p-2 sm:flex-row sm:items-center"
      >
        <div className="flex min-w-0 flex-1 items-center gap-2 pl-2">
          <Plus className="h-4 w-4 shrink-0 text-brand-ink" />
          <input
            type="text"
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="เพิ่มงานใหม่ที่ต้องทำ แล้วกด Enter..."
            className="ring-focus-only h-9 min-w-0 flex-1 bg-transparent text-sm text-ink placeholder:text-ink-muted focus:outline-none"
          />
        </div>
        <div className="flex items-center gap-2">
          {boards.length > 0 && (
            <select
              aria-label="เลือกบอร์ดสำหรับงานใหม่"
              value={targetBoardId}
              onChange={(event) => setSelectedBoardId(event.target.value)}
              className="h-9 min-w-0 flex-1 truncate rounded-xl bg-brand-mist px-2.5 text-xs font-medium text-ink-secondary focus:outline-none sm:max-w-[170px] cursor-pointer"
            >
              {boards.map((board) => (
                <option key={board.id} value={board.id}>
                  {board.title}
                </option>
              ))}
            </select>
          )}
          <button
            type="submit"
            disabled={!title.trim() || !targetBoardId}
            className="btn-brand h-9 shrink-0 rounded-xl px-4 text-xs font-semibold cursor-pointer disabled:opacity-50"
          >
            เพิ่มงาน
          </button>
        </div>
      </form>

      {/* Progress summary strip */}
      <div className="glass-card-static rounded-[24px] p-4 sm:p-5">
        <div className="flex items-center justify-between gap-3 text-xs">
          <span className="font-semibold text-ink-secondary">
            ทำเสร็จแล้ว {completed.length} จาก {tasks.length} งาน
          </span>
          <span
            className={`font-bold tabular-nums ${
              percent === 100 ? 'text-emerald-600 dark:text-emerald-400' : 'text-brand-ink'
            }`}
          >
            {percent}%
          </span>
        </div>
        <div className="progress-track mt-2 h-2 w-full">
          <div
            className="progress-fill h-full"
            data-complete={percent === 100 ? 'true' : 'false'}
            style={{ width: `${percent}%` }}
          />
        </div>

        {/* Pending Tasks */}
        <div className="mt-5">
          <h2 className="mb-2 px-3 text-xs font-bold uppercase tracking-wider text-ink-muted">
            ยังไม่เสร็จ ({pending.length})
          </h2>
          {pending.length === 0 ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl bg-emerald-50/70 py-8 text-sm font-medium text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300">
              <CheckCircle2 className="h-5 w-5" />
              <span>เยี่ยมมาก! เคลียร์งานครบทุกรายการแล้ว</span>
            </div>
          ) : (
            <div className="divide-y divide-line">{pending.map(renderRow)}</div>
          )}
        </div>

        {/* Completed Tasks */}
        {completed.length > 0 && (
          <div className="mt-6 border-t border-line pt-4">
            <button
              type="button"
              onClick={() => setShowCompleted((prev) => !prev)}
              className="mb-2 inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-xs font-bold uppercase tracking-wider text-ink-muted hover:text-ink cursor-pointer"
            >
              {showCompleted ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
              <span>เสร็จแล้ว ({completed.length})</span>
            </button>
            {showCompleted && (
              <div className="divide-y divide-line/60">{completed.map(renderRow)}</div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
