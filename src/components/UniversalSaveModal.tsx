import {
  CheckSquare,
  FileText,
  Image as ImageIcon,
  Link2,
  PlayCircle,
  Plus,
  StickyNote,
  Upload,
  X,
} from 'lucide-react'
import { useRef, useState, type ClipboardEvent, type DragEvent } from 'react'
import { resolveAssetUrl } from '../data/assets'
import type { Board, CreateItemInput, ItemType, PinItem } from '../types/pinora'
import { detectFilePayload, detectTextPayload, extractDomain } from '../utils/contentDetector'

interface UniversalSaveModalProps {
  open: boolean
  boards: Board[]
  editingItem?: PinItem | null
  defaultBoardId?: string
  defaultType?: ItemType
  initialText?: string
  onClose: () => void
  onSave: (input: CreateItemInput, editingItemId?: string) => void
  onCreateBoard: (title: string) => Board
}

const TYPE_OPTIONS: Array<{ id: ItemType; label: string; icon: typeof Link2 }> = [
  { id: 'link', label: 'ลิงก์', icon: Link2 },
  { id: 'image', label: 'รูปภาพ', icon: ImageIcon },
  { id: 'video', label: 'วิดีโอ', icon: PlayCircle },
  { id: 'file', label: 'ไฟล์', icon: FileText },
  { id: 'note', label: 'โน้ต', icon: StickyNote },
  { id: 'task', label: 'งาน', icon: CheckSquare },
]

export function UniversalSaveModal({ open, ...props }: UniversalSaveModalProps) {
  if (!open) return null
  return <UniversalSaveModalContent key={props.editingItem?.id ?? 'new-item'} {...props} />
}

function UniversalSaveModalContent({
  boards,
  editingItem,
  defaultBoardId,
  defaultType,
  initialText,
  onClose,
  onSave,
  onCreateBoard,
}: Omit<UniversalSaveModalProps, 'open'>) {
  const initialDetected = !editingItem && initialText?.trim() ? detectTextPayload(initialText) : null
  const preferredBoard = editingItem?.boardId ?? defaultBoardId
  const fallbackBoard =
    (preferredBoard && boards.some((b) => b.id === preferredBoard)
      ? preferredBoard
      : boards[0]?.id) ?? ''

  const [type, setType] = useState<ItemType>(
    editingItem?.type ?? defaultType ?? initialDetected?.type ?? 'link',
  )
  const [boardId, setBoardId] = useState(fallbackBoard)
  const [title, setTitle] = useState(editingItem?.title ?? initialDetected?.title ?? '')
  const [url, setUrl] = useState(editingItem?.url ?? initialDetected?.url ?? '')
  const [content, setContent] = useState(editingItem?.content ?? initialDetected?.content ?? '')
  const [thumbnailUrl, setThumbnailUrl] = useState<string | undefined>(
    editingItem?.thumbnailUrl ?? initialDetected?.thumbnailUrl,
  )
  const [fileMeta, setFileMeta] = useState<{
    fileName?: string
    fileExt?: string
    mimeType?: string
    sizeMb?: number
  }>(() =>
    editingItem
      ? {
          fileName: editingItem.fileName,
          fileExt: editingItem.fileExt,
          mimeType: editingItem.mimeType,
          sizeMb: editingItem.sizeMb,
        }
      : initialDetected
        ? { sizeMb: initialDetected.sizeMb }
        : {},
  )
  const [tagsText, setTagsText] = useState(editingItem?.tags.join(', ') ?? '')
  const [creatingBoard, setCreatingBoard] = useState(boards.length === 0)
  const [newBoardTitle, setNewBoardTitle] = useState('')
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const resolvedThumb = resolveAssetUrl(thumbnailUrl)

  const applyFile = async (file: File) => {
    const detected = await detectFilePayload(file)
    setType(detected.type)
    setTitle(detected.title)
    setContent(detected.content ?? '')
    setThumbnailUrl(detected.thumbnailUrl)
    setFileMeta({
      fileName: detected.fileName,
      fileExt: detected.fileExt,
      mimeType: detected.mimeType,
      sizeMb: detected.sizeMb,
    })
  }

  const handleDrop = async (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault()
    setIsDragging(false)
    const file = event.dataTransfer.files?.[0]
    if (file) await applyFile(file)
  }

  const handlePaste = async (event: ClipboardEvent<HTMLDivElement>) => {
    const file = Array.from(event.clipboardData.files)[0]
    if (file) {
      event.preventDefault()
      await applyFile(file)
    }
  }

  const handleUrlChange = (value: string) => {
    setUrl(value)
    const trimmed = value.trim()
    if (!trimmed) return
    if (/^https?:\/\/\S+$/i.test(trimmed)) {
      const detected = detectTextPayload(trimmed)
      if (!title.trim()) setTitle(detected.title)
      if (detected.type === 'video' || detected.type === 'image') {
        setType(detected.type)
        if (detected.thumbnailUrl && !thumbnailUrl) setThumbnailUrl(detected.thumbnailUrl)
      }
    }
  }

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!title.trim()) return

    let finalBoardId = boardId
    if (creatingBoard || !finalBoardId) {
      const created = onCreateBoard(newBoardTitle.trim() || 'My Saved Items')
      finalBoardId = created.id
    }

    const trimmedUrl = url.trim()
    const normalizedUrl =
      trimmedUrl && !/^https?:\/\//i.test(trimmedUrl) && trimmedUrl.includes('.')
        ? `https://${trimmedUrl}`
        : trimmedUrl || undefined

    const tags = tagsText
      .split(',')
      .map((tag) => tag.trim().replace(/^#/, ''))
      .filter(Boolean)

    onSave(
      {
        boardId: finalBoardId,
        type,
        title: title.trim(),
        url: normalizedUrl,
        domain: normalizedUrl ? extractDomain(normalizedUrl) : undefined,
        content: content.trim() || undefined,
        thumbnailUrl: type === 'image' ? thumbnailUrl ?? normalizedUrl : thumbnailUrl,
        fileName: fileMeta.fileName,
        fileExt: fileMeta.fileExt,
        mimeType: fileMeta.mimeType,
        sizeMb: fileMeta.sizeMb ?? (type === 'task' || type === 'note' ? 0.05 : 0.3),
        completed: type === 'task' ? Boolean(editingItem?.completed) : undefined,
        tags,
      },
      editingItem?.id,
    )
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-[55] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={editingItem ? 'แก้ไขรายการ' : 'Universal Save — เพิ่มการ์ดใหม่'}
      onPaste={(event) => void handlePaste(event)}
    >
      <div className="animate-fade-in fixed inset-0 bg-[#120d21]/35 backdrop-blur-xs dark:bg-black/68" onClick={onClose} />

      <div className="glass-panel-strong animate-modal-pop relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[28px] p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-ink">
              {editingItem ? 'แก้ไขรายการ' : 'Universal Save'}
            </h2>
            <p className="text-xs text-ink-muted">
              {editingItem
                ? 'ปรับชื่อ รายละเอียด ลิงก์ แท็ก หรือย้ายบอร์ดได้ทันที'
                : 'ลากวางไฟล์ วางภาพด้วย Ctrl+V หรือกรอกลิงก์/โน้ตได้ทันที'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-ink-muted hover:bg-brand-soft hover:text-ink cursor-pointer"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          {/* Type pills */}
          <div className="flex flex-wrap gap-1.5">
            {TYPE_OPTIONS.map(({ id, label, icon: Icon }) => {
              const active = type === id
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => setType(id)}
                  className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? 'bg-brand text-white shadow-xs'
                      : 'bg-white/90 text-ink-secondary shadow-[inset_0_0_0_1px_rgba(124,58,237,0.14)] hover:bg-brand-mist hover:text-brand-ink dark:bg-white/[0.06] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)]'
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{label}</span>
                </button>
              )
            })}
          </div>

          {/* Drop zone for image/file/video */}
          {(type === 'image' || type === 'file' || type === 'video') && (
            <div
              onDragOver={(event) => {
                event.preventDefault()
                setIsDragging(true)
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={(event) => void handleDrop(event)}
              onClick={() => fileInputRef.current?.click()}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-2xl border-[1.5px] border-dashed px-4 py-4 text-center transition-colors ${
                isDragging
                  ? 'border-brand bg-brand-soft'
                  : 'border-violet-200 bg-brand-mist hover:border-brand/50 dark:border-white/15 dark:hover:border-violet-400/50'
              }`}
            >
              {resolvedThumb ? (
                <img
                  src={resolvedThumb}
                  alt="ตัวอย่างรูปภาพ"
                  className="max-h-36 rounded-xl object-contain"
                />
              ) : (
                <>
                  <Upload className="h-5 w-5 text-brand-ink" />
                  <p className="mt-1.5 text-xs font-medium text-ink-secondary">
                    {fileMeta.fileName
                      ? `เลือกแล้ว: ${fileMeta.fileName}`
                      : 'คลิกเพื่อเลือกไฟล์ หรือลากวางที่นี่'}
                  </p>
                </>
              )}
              <input
                ref={fileInputRef}
                type="file"
                accept={type === 'image' ? 'image/*' : type === 'video' ? 'video/*' : undefined}
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  if (file) void applyFile(file)
                  event.target.value = ''
                }}
              />
            </div>
          )}

          {/* Board selector */}
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="save-board-select" className="text-xs font-semibold text-ink-secondary">
                บอร์ด
              </label>
              {boards.length > 0 && (
                <button
                  type="button"
                  onClick={() => setCreatingBoard((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-ink hover:underline cursor-pointer"
                >
                  <Plus className="h-3 w-3" />
                  <span>{creatingBoard ? 'เลือกบอร์ดเดิม' : 'สร้างบอร์ดใหม่'}</span>
                </button>
              )}
            </div>

            {creatingBoard ? (
              <input
                type="text"
                required
                value={newBoardTitle}
                onChange={(event) => setNewBoardTitle(event.target.value)}
                placeholder="ตั้งชื่อบอร์ดใหม่..."
                className="ring-focus-only h-10 w-full rounded-xl bg-white px-3.5 text-sm text-ink shadow-[inset_0_0_0_1px_rgba(124,58,237,0.18)] focus:shadow-[inset_0_0_0_1.5px_rgba(124,58,237,0.5)] focus:outline-none dark:bg-white/[0.06] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)]"
              />
            ) : (
              <select
                id="save-board-select"
                value={boardId}
                onChange={(event) => setBoardId(event.target.value)}
                className="ring-focus-only h-10 w-full rounded-xl bg-white px-3 text-sm text-ink shadow-[inset_0_0_0_1px_rgba(124,58,237,0.18)] focus:shadow-[inset_0_0_0_1.5px_rgba(124,58,237,0.5)] focus:outline-none dark:bg-white/[0.06] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)]"
              >
                {boards.map((board) => (
                  <option key={board.id} value={board.id}>
                    {board.title} ({board.category})
                  </option>
                ))}
              </select>
            )}
          </div>

          {/* URL input */}
          {(type === 'link' || type === 'video' || type === 'image') && (
            <div>
              <label htmlFor="save-url-input" className="mb-1.5 block text-xs font-semibold text-ink-secondary">
                URL {type === 'link' ? <span className="text-brand-ink">*</span> : '(ถ้ามี)'}
              </label>
              <input
                id="save-url-input"
                type="text"
                required={type === 'link'}
                value={url}
                onChange={(event) => handleUrlChange(event.target.value)}
                placeholder="https://..."
                className="ring-focus-only h-10 w-full rounded-xl bg-white px-3.5 text-sm text-ink placeholder:text-ink-muted shadow-[inset_0_0_0_1px_rgba(124,58,237,0.18)] focus:shadow-[inset_0_0_0_1.5px_rgba(124,58,237,0.5)] focus:outline-none dark:bg-white/[0.06] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)]"
              />
            </div>
          )}

          {/* Title */}
          <div>
            <label htmlFor="save-title-input" className="mb-1.5 block text-xs font-semibold text-ink-secondary">
              {type === 'task' ? 'ชื่องาน' : 'หัวข้อ / ชื่อรายการ'} <span className="text-brand-ink">*</span>
            </label>
            <input
              id="save-title-input"
              type="text"
              required
              autoFocus
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder={
                type === 'task' ? 'เช่น ส่งไฟล์สไลด์ให้ทีมภายในวันศุกร์' : 'ตั้งชื่อให้ค้นหาง่าย...'
              }
              className="ring-focus-only h-10 w-full rounded-xl bg-white px-3.5 text-sm text-ink placeholder:text-ink-muted shadow-[inset_0_0_0_1px_rgba(124,58,237,0.18)] focus:shadow-[inset_0_0_0_1.5px_rgba(124,58,237,0.5)] focus:outline-none dark:bg-white/[0.06] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)]"
            />
          </div>

          {/* Note / description */}
          {type !== 'task' && (
            <div>
              <label htmlFor="save-content-input" className="mb-1.5 block text-xs font-semibold text-ink-secondary">
                {type === 'note' ? 'เนื้อหาโน้ต' : 'รายละเอียดเพิ่มเติม'}
              </label>
              <textarea
                id="save-content-input"
                rows={type === 'note' ? 4 : 2}
                value={content}
                onChange={(event) => setContent(event.target.value)}
                placeholder="จดบริบทสั้นๆ ว่าเก็บสิ่งนี้ไว้ทำไม..."
                className="ring-focus-only w-full resize-none rounded-xl bg-white px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted shadow-[inset_0_0_0_1px_rgba(124,58,237,0.18)] focus:shadow-[inset_0_0_0_1.5px_rgba(124,58,237,0.5)] focus:outline-none dark:bg-white/[0.06] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)]"
              />
            </div>
          )}

          {/* Tags */}
          <div>
            <label htmlFor="save-tags-input" className="mb-1.5 block text-xs font-semibold text-ink-secondary">
              แท็ก (คั่นด้วยเครื่องหมายจุลภาค)
            </label>
            <input
              id="save-tags-input"
              type="text"
              value={tagsText}
              onChange={(event) => setTagsText(event.target.value)}
              placeholder="เช่น design, important, 2026"
              className="ring-focus-only h-10 w-full rounded-xl bg-white px-3.5 text-sm text-ink placeholder:text-ink-muted shadow-[inset_0_0_0_1px_rgba(124,58,237,0.18)] focus:shadow-[inset_0_0_0_1.5px_rgba(124,58,237,0.5)] focus:outline-none dark:bg-white/[0.06] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.12)]"
            />
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-line pt-4">
            <button
              type="button"
              onClick={onClose}
              className="btn-glass h-10 rounded-xl px-4 text-sm font-medium cursor-pointer"
            >
              ยกเลิก
            </button>
            <button
              id="universal-save-submit-btn"
              type="submit"
              className="btn-brand h-10 rounded-xl px-5 text-sm font-semibold cursor-pointer"
            >
              {editingItem ? 'บันทึกการแก้ไข' : 'บันทึกการ์ด'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
