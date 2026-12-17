import { ArrowUpRight, Plus, Sparkles, Upload } from 'lucide-react'
import { useMemo, useRef, useState, type ClipboardEvent, type DragEvent } from 'react'
import type { Board } from '../types/pinora'
import {
  detectFilePayload,
  detectTextPayload,
  ITEM_TYPE_META,
  suggestBoardForText,
} from '../utils/contentDetector'

interface UniversalSaveCardProps {
  boards: Board[]
  onOpenModal: (initial?: { text?: string; boardId?: string }) => void
  onInstantSave: (
    boardId: string,
    payload: Awaited<ReturnType<typeof detectFilePayload>>,
  ) => void
  onError: (message: string) => void
}

export function UniversalSaveCard({
  boards,
  onOpenModal,
  onInstantSave,
  onError,
}: UniversalSaveCardProps) {
  const [isDragging, setIsDragging] = useState(false)
  const [quickText, setQuickText] = useState('')
  const [manualBoardId, setManualBoardId] = useState<string | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const dragDepthRef = useRef(0)

  const suggestion = useMemo(() => suggestBoardForText(quickText, boards), [boards, quickText])
  const targetBoardId = useMemo(() => {
    if (manualBoardId && boards.some((b) => b.id === manualBoardId)) return manualBoardId
    return suggestion?.board.id ?? boards[0]?.id ?? ''
  }, [boards, manualBoardId, suggestion])

  const isAutoMatched = Boolean(!manualBoardId && suggestion?.matched && quickText.trim())
  const previewType = quickText.trim() ? detectTextPayload(quickText).type : null

  const handleFiles = async (fileList: FileList | File[]) => {
    const files = Array.from(fileList)
    if (files.length === 0) return
    if (!targetBoardId) {
      onError('กรุณาสร้างบอร์ดก่อนบันทึกไฟล์')
      return
    }
    setIsProcessing(true)
    try {
      for (const file of files.slice(0, 5)) {
        const payload = await detectFilePayload(file)
        const boardForFile = manualBoardId
          ? manualBoardId
          : (suggestBoardForText(file.name, boards)?.board.id ?? targetBoardId)
        onInstantSave(boardForFile, payload)
      }
    } catch (error) {
      onError(error instanceof Error ? error.message : 'ไม่สามารถอ่านไฟล์ได้')
    } finally {
      setIsProcessing(false)
    }
  }

  const handleDragEnter = (event: DragEvent<HTMLElement>) => {
    event.preventDefault()
    event.stopPropagation()
    dragDepthRef.current += 1
    setIsDragging(true)
  }

  const handleDragLeave = (event: DragEvent<HTMLElement>) => {
    event.preventDefault()
    event.stopPropagation()
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1)
    if (dragDepthRef.current === 0) setIsDragging(false)
  }

  const handleDrop = async (event: DragEvent<HTMLElement>) => {
    event.preventDefault()
    event.stopPropagation()
    dragDepthRef.current = 0
    setIsDragging(false)

    if (event.dataTransfer.files && event.dataTransfer.files.length > 0) {
      await handleFiles(event.dataTransfer.files)
      return
    }

    const droppedText =
      event.dataTransfer.getData('text/uri-list') || event.dataTransfer.getData('text/plain')
    if (droppedText.trim() && targetBoardId) {
      onInstantSave(targetBoardId, detectTextPayload(droppedText))
    }
  }

  const handlePaste = async (event: ClipboardEvent<HTMLElement>) => {
    const clipboardFiles = Array.from(event.clipboardData.files)
    if (clipboardFiles.length > 0) {
      event.preventDefault()
      await handleFiles(clipboardFiles)
      return
    }
    const target = event.target as HTMLElement
    if (target.tagName !== 'INPUT' && target.tagName !== 'TEXTAREA' && target.tagName !== 'SELECT') {
      const text = event.clipboardData.getData('text/plain')
      if (text.trim() && targetBoardId) {
        event.preventDefault()
        onInstantSave(targetBoardId, detectTextPayload(text))
      }
    }
  }

  const handleQuickSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    const trimmed = quickText.trim()
    if (!trimmed) {
      onOpenModal({ boardId: targetBoardId || undefined })
      return
    }
    if (!targetBoardId) {
      onOpenModal({ text: trimmed })
      return
    }
    onInstantSave(targetBoardId, detectTextPayload(trimmed))
    setQuickText('')
    setManualBoardId(null)
  }

  return (
    <section
      id="universal-save-card"
      data-dragging={isDragging ? 'true' : 'false'}
      onDragEnter={handleDragEnter}
      onDragLeave={handleDragLeave}
      onDragOver={(event) => {
        event.preventDefault()
        event.stopPropagation()
      }}
      onDrop={(event) => void handleDrop(event)}
      onPaste={(event) => void handlePaste(event)}
      tabIndex={0}
      aria-label="เพิ่มการ์ดใหม่แบบ Universal Save — ลากวางไฟล์หรือวางลิงก์ ข้อความ รูปภาพ"
      className="glass-dropzone animate-fade-up flex min-h-[258px] flex-col justify-between gap-4 rounded-[26px] p-5"
    >
      <div className="flex flex-col items-center pt-1 text-center">
        <button
          type="button"
          onClick={() => onOpenModal({ boardId: targetBoardId || undefined })}
          className="flex h-12 w-12 items-center justify-center rounded-2xl bg-white text-brand-ink shadow-[0_10px_24px_-12px_rgba(124,58,237,0.5)] ring-1 ring-violet-200/70 transition-transform hover:scale-105 dark:bg-white/[0.08] dark:ring-white/15 cursor-pointer"
          aria-label="เปิดหน้าต่างเพิ่มการ์ดใหม่"
        >
          {isDragging ? <Upload className="h-5 w-5" /> : <Plus className="h-6 w-6 stroke-[2.25]" />}
        </button>

        <h2 className="mt-3 text-[16px] font-bold tracking-tight text-ink">
          {isDragging ? 'ปล่อยไฟล์หรือลิงก์ตรงนี้เลย' : '+ Add New Card'}
        </h2>
        <p className="mt-1 max-w-[250px] text-xs leading-relaxed text-ink-secondary">
          {isProcessing
            ? 'กำลังจัดเก็บและประมวลผลไฟล์...'
            : 'ลากวางไฟล์ รูปภาพ หรือกด Ctrl+V วางจากคลิปบอร์ดได้จากทุกหน้า'}
        </p>
      </div>

      <form onSubmit={handleQuickSubmit} className="space-y-2.5">
        <div className="relative">
          <input
            id="universal-save-inline-input"
            type="text"
            value={quickText}
            onChange={(event) => setQuickText(event.target.value)}
            placeholder="วางลิงก์ https://..., โน้ต หรือ [ ] งาน..."
            className="ring-focus-only h-10 w-full rounded-xl bg-white/95 pl-3 pr-16 text-xs text-ink placeholder:text-ink-muted shadow-[inset_0_0_0_1px_rgba(124,58,237,0.16)] transition-all focus:bg-white focus:shadow-[inset_0_0_0_1.5px_rgba(124,58,237,0.48)] focus:outline-none dark:bg-white/[0.06] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)] dark:focus:bg-white/[0.1]"
          />
          {previewType && (
            <span
              className={`pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 rounded-full px-2 py-0.5 text-[10px] font-semibold ${ITEM_TYPE_META[previewType].chipBg} ${ITEM_TYPE_META[previewType].chipText}`}
            >
              {ITEM_TYPE_META[previewType].labelTh}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          {boards.length > 0 && (
            <label
              className={`inline-flex h-9 min-w-0 flex-1 items-center gap-1 rounded-xl px-2.5 text-xs font-medium shadow-[inset_0_0_0_1px_rgba(124,58,237,0.14)] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)] ${
                isAutoMatched
                  ? 'bg-brand-soft text-brand-ink'
                  : 'bg-white/90 text-ink-secondary dark:bg-white/[0.06]'
              }`}
            >
              {isAutoMatched && <Sparkles className="h-3 w-3 shrink-0" />}
              <select
                aria-label="เลือกบอร์ดปลายทาง"
                value={targetBoardId}
                onChange={(event) => setManualBoardId(event.target.value)}
                className="ring-focus-only min-w-0 flex-1 truncate bg-transparent font-medium focus:outline-none cursor-pointer"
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
            type="submit"
            disabled={isProcessing}
            className="btn-brand inline-flex h-9 shrink-0 items-center gap-1 rounded-xl px-3.5 text-xs font-semibold cursor-pointer disabled:opacity-60"
          >
            <span>{quickText.trim() ? 'บันทึก' : 'สร้างการ์ด'}</span>
            {!quickText.trim() && <ArrowUpRight className="h-3.5 w-3.5" />}
          </button>
        </div>

        <div className="flex items-center justify-between pt-0.5 text-[11px] text-ink-muted">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1 font-medium text-brand-ink hover:underline cursor-pointer"
          >
            <Upload className="h-3 w-3" />
            <span>เลือกไฟล์ / รูปภาพ</span>
          </button>
          <button
            type="button"
            onClick={() => onOpenModal({ text: quickText, boardId: targetBoardId || undefined })}
            className="font-medium text-ink-secondary hover:text-brand-ink cursor-pointer"
          >
            โหมดละเอียด
          </button>
        </div>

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
      </form>
    </section>
  )
}
