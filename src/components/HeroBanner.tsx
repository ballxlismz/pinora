import {
  CheckCircle2,
  CornerDownLeft,
  HardDrive,
  LayoutGrid,
  Paperclip,
  Sparkles,
} from 'lucide-react'
import { useMemo, useRef, useState, type ClipboardEvent, type DragEvent } from 'react'
import { HERO_BANNER_IMAGE } from '../data/assets'
import type { Board } from '../types/pinora'
import { getGreetingByHour, type WorkspaceStats } from '../utils/boardMetrics'
import {
  detectFilePayload,
  detectTextPayload,
  formatStorageSize,
  ITEM_TYPE_META,
  suggestBoardForText,
} from '../utils/contentDetector'

interface HeroBannerProps {
  boards: Board[]
  stats: WorkspaceStats
  storageQuotaMb: number
  onJumpToBoards: () => void
  onJumpToTasks: () => void
  onQuickSave: (
    boardId: string,
    payload: Awaited<ReturnType<typeof detectFilePayload>>,
  ) => void
  onOpenDetailedSave: (initialText?: string) => void
  onError: (message: string) => void
}

export function HeroBanner({
  boards,
  stats,
  storageQuotaMb,
  onJumpToBoards,
  onJumpToTasks,
  onQuickSave,
  onOpenDetailedSave,
  onError,
}: HeroBannerProps) {
  const greeting = getGreetingByHour()
  const [text, setText] = useState('')
  const [manualBoardId, setManualBoardId] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const dragDepthRef = useRef(0)

  const detected = useMemo(() => (text.trim() ? detectTextPayload(text) : null), [text])
  const suggestion = useMemo(() => suggestBoardForText(text, boards), [boards, text])

  const targetBoardId = useMemo(() => {
    if (manualBoardId && boards.some((b) => b.id === manualBoardId)) return manualBoardId
    return suggestion?.board.id ?? boards[0]?.id ?? ''
  }, [boards, manualBoardId, suggestion])

  const isAutoMatched = Boolean(!manualBoardId && suggestion?.matched && text.trim())

  const handleFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList)
    if (files.length === 0) return
    if (!boards.length) {
      onError('กรุณาสร้างบอร์ดก่อนบันทึกไฟล์')
      return
    }
    setIsSaving(true)
    try {
      for (const file of files.slice(0, 5)) {
        const payload = await detectFilePayload(file)
        const fileSuggestion = manualBoardId
          ? manualBoardId
          : (suggestBoardForText(file.name, boards)?.board.id ?? boards[0].id)
        onQuickSave(fileSuggestion, payload)
      }
    } catch (err) {
      onError(err instanceof Error ? err.message : 'ไม่สามารถอ่านไฟล์ได้')
    } finally {
      setIsSaving(false)
    }
  }

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    const trimmed = text.trim()
    if (!trimmed) {
      onOpenDetailedSave()
      return
    }
    if (!targetBoardId) {
      onOpenDetailedSave(trimmed)
      return
    }
    onQuickSave(targetBoardId, detectTextPayload(trimmed))
    setText('')
    setManualBoardId(null)
  }

  const handlePaste = async (event: ClipboardEvent<HTMLFormElement>) => {
    const files = Array.from(event.clipboardData.files)
    if (files.length > 0) {
      event.preventDefault()
      await handleFiles(files)
    }
  }

  const handleDragEnter = (event: DragEvent<HTMLFormElement>) => {
    event.preventDefault()
    event.stopPropagation()
    dragDepthRef.current += 1
    setIsDragging(true)
  }

  const handleDragLeave = (event: DragEvent<HTMLFormElement>) => {
    event.preventDefault()
    event.stopPropagation()
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1)
    if (dragDepthRef.current === 0) setIsDragging(false)
  }

  const handleDrop = async (event: DragEvent<HTMLFormElement>) => {
    event.preventDefault()
    event.stopPropagation()
    dragDepthRef.current = 0
    setIsDragging(false)
    if (event.dataTransfer.files?.length) {
      await handleFiles(event.dataTransfer.files)
      return
    }
    const dropped =
      event.dataTransfer.getData('text/uri-list') || event.dataTransfer.getData('text/plain')
    if (dropped.trim()) {
      setText(dropped.trim())
    }
  }

  return (
    <section
      aria-label="ภาพรวมและแถบส่งเก็บด่วน Pinora"
      className="glass-panel animate-fade-up relative overflow-hidden rounded-[28px] px-4 py-4 sm:px-7 sm:py-6"
    >
      {/* Sunlit / twilight lavender glass & flowers backdrop */}
      <div className="pointer-events-none absolute inset-0">
        <img
          src={HERO_BANNER_IMAGE}
          alt=""
          aria-hidden="true"
          className="h-full w-full object-cover object-right opacity-80 transition-all duration-300 sm:opacity-95 dark:opacity-55 dark:brightness-[0.62] dark:saturate-125"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-white/96 via-white/86 to-white/35 sm:via-white/80 sm:to-white/10 dark:from-[#130f20]/96 dark:via-[#151024]/88 dark:to-[#1a132c]/45" />
        <div className="absolute inset-0 bg-gradient-to-t from-white/75 via-transparent to-white/15 sm:hidden dark:from-[#130f20]/85 dark:to-[#130f20]/25" />
      </div>

      <div className="relative z-10 flex flex-col gap-3.5 sm:gap-4">
        {/* Top Row: Greeting + Compact Inline Stats */}
        <div className="flex flex-col gap-3 xl:flex-row xl:items-end xl:justify-between">
          <div className="min-w-0">
            <h1 className="text-[20px] font-bold tracking-[-0.025em] text-ink sm:text-[26px] leading-tight">
              {greeting}, ยินดีต้อนรับสู่ Pinora
            </h1>
            <p className="mt-0.5 text-[12.5px] text-ink-secondary sm:text-[14px]">
              เก็บลิงก์ รูป วิดีโอ ไฟล์ และโน้ตไว้ในที่เดียว — ไม่ต้องส่งเข้าแชทตัวเองอีกต่อไป
            </p>
          </div>

          {/* 3 Compact Summary Stats — single sleek horizontal row on both mobile and desktop */}
          <div className="grid grid-cols-3 gap-1.5 sm:inline-flex sm:w-auto sm:items-stretch sm:gap-2">
            <button
              type="button"
              onClick={onJumpToBoards}
              className="glass-chip group flex flex-col justify-center rounded-2xl px-2.5 py-2 text-left transition-transform hover:-translate-y-0.5 sm:min-w-[114px] sm:px-3.5 cursor-pointer"
            >
              <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-ink-muted sm:text-[11px]">
                <LayoutGrid className="h-3 w-3 text-brand-ink" />
                <span>Boards</span>
              </span>
              <span className="mt-0.5 flex items-baseline gap-1">
                <span className="text-[15px] font-bold tracking-tight text-ink tabular-nums sm:text-[18px]">
                  {stats.activeBoards}
                </span>
                <span className="hidden text-[11px] text-ink-muted sm:inline tabular-nums">
                  · {stats.totalItems} ชิ้น
                </span>
              </span>
            </button>

            <div className="glass-chip flex flex-col justify-center rounded-2xl px-2.5 py-2 sm:min-w-[144px] sm:px-3.5">
              <span className="inline-flex items-center gap-1 text-[10.5px] font-medium text-ink-muted sm:text-[11px]">
                <HardDrive className="h-3 w-3 text-indigo-500 dark:text-indigo-400" />
                <span>พื้นที่</span>
              </span>
              <span className="mt-0.5 flex items-baseline gap-1 whitespace-nowrap">
                <span className="text-[14px] font-bold tracking-tight text-ink tabular-nums sm:text-[17px]">
                  {formatStorageSize(stats.storageUsedMb)}
                </span>
                <span className="hidden text-[10.5px] text-ink-muted sm:inline tabular-nums">
                  / {formatStorageSize(storageQuotaMb)}
                </span>
              </span>
              <div className="progress-track mt-1 hidden h-1 w-full sm:block">
                <div
                  className="progress-fill h-full"
                  style={{ width: `${Math.max(4, stats.storagePercent)}%` }}
                />
              </div>
            </div>

            <button
              type="button"
              onClick={onJumpToTasks}
              className="glass-chip group flex flex-col justify-center rounded-2xl px-2.5 py-2 text-left transition-transform hover:-translate-y-0.5 sm:min-w-[134px] sm:px-3.5 cursor-pointer"
            >
              <span className="inline-flex items-center justify-between gap-1 text-[10.5px] font-medium text-ink-muted sm:text-[11px]">
                <span className="inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3 w-3 text-emerald-500 dark:text-emerald-400" />
                  <span>งานเสร็จ</span>
                </span>
                <span className="hidden font-semibold text-brand-ink sm:inline tabular-nums">
                  {stats.taskPercent}%
                </span>
              </span>
              <span className="mt-0.5 flex items-baseline gap-1">
                <span className="text-[14px] font-bold tracking-tight text-ink tabular-nums sm:text-[17px]">
                  {stats.completedTasks}
                  <span className="text-[12px] font-semibold text-ink-muted">
                    /{stats.totalTasks}
                  </span>
                </span>
                <span className="text-[10.5px] font-semibold text-brand-ink sm:hidden tabular-nums">
                  {stats.taskPercent}%
                </span>
              </span>
              <div className="progress-track mt-1 hidden h-1 w-full sm:block">
                <div
                  className="progress-fill h-full"
                  data-complete={stats.taskPercent === 100 ? 'true' : 'false'}
                  style={{ width: `${stats.taskPercent}%` }}
                />
              </div>
            </button>
          </div>
        </div>

        {/* Instant "Drop-Like-Chat" Smart Capture Bar */}
        <form
          id="hero-quick-capture-form"
          data-dragging={isDragging ? 'true' : 'false'}
          onSubmit={handleSubmit}
          onPaste={(event) => void handlePaste(event)}
          onDragEnter={handleDragEnter}
          onDragLeave={handleDragLeave}
          onDragOver={(event) => {
            event.preventDefault()
            event.stopPropagation()
          }}
          onDrop={(event) => void handleDrop(event)}
          className="glass-capture flex max-w-3xl flex-col gap-2 rounded-2xl p-1.5 sm:flex-row sm:items-center sm:gap-1.5"
        >
          <div className="flex min-w-0 flex-1 items-center gap-1.5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title="แนบไฟล์หรือรูปภาพ"
              aria-label="แนบไฟล์หรือรูปภาพ"
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-xl text-ink-muted transition-colors hover:bg-brand-soft hover:text-brand-ink cursor-pointer"
            >
              <Paperclip className="h-4 w-4" />
            </button>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="hidden"
              onChange={(event) => {
                if (event.target.files) {
                  void handleFiles(event.target.files)
                  event.target.value = ''
                }
              }}
            />

            <input
              id="hero-quick-capture-input"
              type="text"
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder={
                isDragging
                  ? 'ปล่อยไฟล์หรือลิงก์เพื่อบันทึกทันที...'
                  : 'วางลิงก์, จดโน้ต หรือพิมพ์ [ ] งาน — ไวเหมือนส่งแชทตัวเอง'
              }
              aria-label="ส่งเก็บลิงก์ โน้ต หรือเช็กลิสต์ด่วน"
              className="ring-focus-only h-9 min-w-0 flex-1 bg-transparent text-[13.5px] text-ink placeholder:text-ink-muted focus:outline-none"
            />

            {detected && (
              <span
                className={`hidden shrink-0 rounded-full px-2 py-0.5 text-[10.5px] font-semibold sm:inline-flex ${ITEM_TYPE_META[detected.type].chipBg} ${ITEM_TYPE_META[detected.type].chipText}`}
              >
                {ITEM_TYPE_META[detected.type].labelTh}
              </span>
            )}
          </div>

          <div className="flex items-center justify-between gap-1.5 border-t border-line pt-1.5 sm:justify-end sm:border-t-0 sm:border-l sm:pl-2 sm:pt-0">
            {boards.length > 0 && (
              <label
                className={`inline-flex h-8 min-w-0 max-w-[175px] items-center gap-1 rounded-xl px-2 text-xs font-medium transition-colors ${
                  isAutoMatched
                    ? 'bg-brand-soft text-brand-ink'
                    : 'bg-brand-mist text-ink-secondary'
                }`}
                title={isAutoMatched ? 'ระบบแนะนำบอร์ดให้อัตโนมัติจากข้อความ' : 'เลือกบอร์ดปลายทาง'}
              >
                {isAutoMatched && <Sparkles className="h-3 w-3 shrink-0 text-brand-ink" />}
                <select
                  id="hero-capture-board-select"
                  aria-label="เลือกบอร์ดปลายทางสำหรับบันทึกด่วน"
                  value={targetBoardId}
                  onChange={(event) => setManualBoardId(event.target.value)}
                  className="ring-focus-only min-w-0 truncate bg-transparent font-medium focus:outline-none cursor-pointer"
                >
                  {boards.map((board) => (
                    <option key={board.id} value={board.id}>
                      {board.title}
                    </option>
                  ))}
                </select>
              </label>
            )}

            <button
              id="hero-quick-capture-submit"
              type="submit"
              disabled={isSaving}
              className="btn-brand inline-flex h-8 shrink-0 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              <span>{isSaving ? 'กำลังเก็บ...' : 'เก็บเลย'}</span>
              <CornerDownLeft className="h-3.5 w-3.5" />
            </button>
          </div>
        </form>
      </div>
    </section>
  )
}
