import { Check, Upload, X } from 'lucide-react'
import { useRef, useState } from 'react'
import { BOARD_ACCENT_LIST, COVER_PRESETS, resolveAssetUrl } from '../data/assets'
import type { Board, BoardAccent, CollageLayout, CreateBoardInput } from '../types/pinora'
import { compressImageFile } from '../utils/contentDetector'

interface BoardFormModalProps {
  open: boolean
  editingBoard?: Board | null
  onClose: () => void
  onSubmit: (input: CreateBoardInput, editingId?: string) => void
}

const CATEGORY_SUGGESTIONS = [
  'Work',
  'Learning',
  'Travel',
  'Inspiration',
  'Lifestyle',
  'Personal',
  'Design',
  'Finance',
]

const LAYOUT_OPTIONS: Array<{ id: CollageLayout; label: string }> = [
  { id: 'feature-left', label: 'Collage 3 ภาพ' },
  { id: 'split-two', label: 'แบ่งคู่ 2 ภาพ' },
  { id: 'single-wide', label: 'ปกเดี่ยวแนวนอน' },
  { id: 'single-tall', label: 'ปกเดี่ยวแนวตั้ง' },
]

export function BoardFormModal({ open, editingBoard, onClose, onSubmit }: BoardFormModalProps) {
  if (!open) return null
  return (
    <BoardFormModalContent
      key={editingBoard?.id ?? 'new-board'}
      editingBoard={editingBoard}
      onClose={onClose}
      onSubmit={onSubmit}
    />
  )
}

function BoardFormModalContent({
  editingBoard,
  onClose,
  onSubmit,
}: Omit<BoardFormModalProps, 'open'>) {
  const [title, setTitle] = useState(editingBoard?.title ?? '')
  const [subtitle, setSubtitle] = useState(editingBoard?.subtitle ?? '')
  const [category, setCategory] = useState(editingBoard?.category ?? 'Personal')
  const [accent, setAccent] = useState<BoardAccent['id']>(editingBoard?.accent ?? 'violet')
  const [layout, setLayout] = useState<CollageLayout>(editingBoard?.layout ?? 'feature-left')
  const [coverImages, setCoverImages] = useState<string[]>(
    editingBoard?.coverImages.length
      ? editingBoard.coverImages
      : ['asset:ideas-glass', 'asset:ideas-prism', 'asset:work-notes'],
  )
  const fileInputRef = useRef<HTMLInputElement>(null)

  const toggleCoverPreset = (key: string) => {
    setCoverImages((prev) => {
      if (prev.includes(key)) {
        return prev.length > 1 ? prev.filter((item) => item !== key) : prev
      }
      const next = [...prev, key]
      return next.slice(-3)
    })
  }

  const handleUploadCover = async (files: FileList | null) => {
    if (!files || files.length === 0) return
    const file = files[0]
    if (!file.type.startsWith('image/')) return
    const dataUrl = await compressImageFile(file, 1000, 0.8)
    setCoverImages((prev) => [dataUrl, ...prev.filter((item) => item !== dataUrl)].slice(0, 3))
  }

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    if (!title.trim()) return
    onSubmit(
      {
        title: title.trim(),
        subtitle: subtitle.trim(),
        category: category.trim() || 'General',
        accent,
        layout,
        coverImages,
      },
      editingBoard?.id,
    )
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-[55] flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-label={editingBoard ? 'แก้ไขบอร์ด' : 'สร้างบอร์ดใหม่'}
    >
      <div className="animate-fade-in fixed inset-0 bg-[#120d21]/35 backdrop-blur-xs dark:bg-black/65" onClick={onClose} />

      <div className="glass-panel-strong animate-modal-pop relative z-10 max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-[28px] p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold tracking-tight text-ink">
              {editingBoard ? 'แก้ไขบอร์ด' : 'สร้างบอร์ดใหม่'}
            </h2>
            <p className="text-xs text-ink-muted">จัดหมวดหมู่ลิงก์ รูปภาพ ไฟล์ และเช็กลิสต์ให้อยู่ในที่เดียว</p>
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

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label htmlFor="board-title-input" className="mb-1.5 block text-xs font-semibold text-ink-secondary">
              ชื่อบอร์ด <span className="text-brand-ink">*</span>
            </label>
            <input
              id="board-title-input"
              type="text"
              required
              autoFocus
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="เช่น Side Project, สูตรอาหาร, ทริปเชียงใหม่..."
              className="h-10 w-full rounded-xl border border-violet-200/80 bg-white px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-brand/55 focus:outline-none dark:border-white/10 dark:bg-white/[0.06] dark:focus:border-violet-400/60"
            />
          </div>

          <div>
            <label htmlFor="board-subtitle-input" className="mb-1.5 block text-xs font-semibold text-ink-secondary">
              คำอธิบายสั้นๆ
            </label>
            <input
              id="board-subtitle-input"
              type="text"
              value={subtitle}
              onChange={(event) => setSubtitle(event.target.value)}
              placeholder="เก็บอะไรไว้ในบอร์ดนี้บ้าง?"
              className="h-10 w-full rounded-xl border border-violet-200/80 bg-white px-3.5 text-sm text-ink placeholder:text-ink-muted focus:border-brand/55 focus:outline-none dark:border-white/10 dark:bg-white/[0.06] dark:focus:border-violet-400/60"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="board-category-input" className="mb-1.5 block text-xs font-semibold text-ink-secondary">
                หมวดหมู่
              </label>
              <input
                id="board-category-input"
                type="text"
                list="board-category-list"
                value={category}
                onChange={(event) => setCategory(event.target.value)}
                className="h-10 w-full rounded-xl border border-violet-200/80 bg-white px-3 text-sm text-ink focus:border-brand/55 focus:outline-none dark:border-white/10 dark:bg-white/[0.06] dark:focus:border-violet-400/60"
              />
              <datalist id="board-category-list">
                {CATEGORY_SUGGESTIONS.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-ink-secondary">สีป้ายแท็ก</label>
              <div className="flex h-10 items-center gap-2">
                {BOARD_ACCENT_LIST.map((item) => {
                  const selected = accent === item.id
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setAccent(item.id)}
                      title={item.label}
                      aria-label={`เลือกสี ${item.label}`}
                      className={`inline-flex h-7 w-7 items-center justify-center rounded-full ${item.dot} transition-transform hover:scale-110 cursor-pointer ${
                        selected ? 'ring-2 ring-brand ring-offset-2 dark:ring-offset-[#161223]' : ''
                      }`}
                    >
                      {selected && <Check className="h-3.5 w-3.5 text-white stroke-[3]" />}
                    </button>
                  )
                })}
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-ink-secondary">รูปแบบภาพปก</label>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {LAYOUT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setLayout(opt.id)}
                  className={`rounded-xl border px-2.5 py-2 text-xs font-medium transition-all cursor-pointer ${
                    layout === opt.id
                      ? 'border-brand bg-brand-soft text-brand-ink font-semibold'
                      : 'border-violet-200/70 bg-white/80 text-ink-secondary hover:bg-brand-mist dark:border-white/10 dark:bg-white/[0.05]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <div className="mb-2 flex items-center justify-between">
              <label className="text-xs font-semibold text-ink-secondary">
                เลือกภาพปก / Collage (สูงสุด 3 ภาพ)
              </label>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1 text-xs font-semibold text-brand-ink hover:underline cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>อัปโหลดรูปเอง</span>
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(event) => {
                  void handleUploadCover(event.target.files)
                  event.target.value = ''
                }}
              />
            </div>

            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
              {coverImages
                .filter((src) => !src.startsWith('asset:'))
                .map((customSrc) => (
                  <button
                    key={customSrc}
                    type="button"
                    onClick={() => toggleCoverPreset(customSrc)}
                    className="relative aspect-square overflow-hidden rounded-xl ring-2 ring-brand cursor-pointer"
                    title="รูปที่อัปโหลด (คลิกเพื่อเอาออก)"
                  >
                    <img src={customSrc} alt="ภาพปกที่อัปโหลด" className="h-full w-full object-cover" />
                    <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-brand text-[10px] font-bold text-white">
                      {coverImages.indexOf(customSrc) + 1}
                    </span>
                  </button>
                ))}
              {COVER_PRESETS.map((preset) => {
                const index = coverImages.indexOf(preset.key)
                const selected = index !== -1
                return (
                  <button
                    key={preset.key}
                    type="button"
                    onClick={() => toggleCoverPreset(preset.key)}
                    title={preset.label}
                    className={`relative aspect-square overflow-hidden rounded-xl transition-all cursor-pointer ${
                      selected
                        ? 'ring-2 ring-brand ring-offset-1 dark:ring-offset-[#161223]'
                        : 'opacity-80 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={resolveAssetUrl(preset.key)}
                      alt={preset.label}
                      className="h-full w-full object-cover"
                    />
                    {selected && (
                      <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-brand text-[10px] font-bold text-white">
                        {index + 1}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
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
              id="board-form-submit-btn"
              type="submit"
              className="btn-brand h-10 rounded-xl px-5 text-sm font-semibold cursor-pointer"
            >
              {editingBoard ? 'บันทึกการแก้ไข' : 'สร้างบอร์ด'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
