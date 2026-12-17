import {
  Archive,
  ArrowUpDown,
  LayoutGrid,
  List,
  Plus,
  SearchX,
  Trash2,
  Upload,
} from 'lucide-react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { BoardCard } from './components/BoardCard'
import { BoardDetailModal } from './components/BoardDetailModal'
import { BoardFormModal } from './components/BoardFormModal'
import { EmptyState } from './components/EmptyState'
import { HeroBanner } from './components/HeroBanner'
import { ImageLightbox, type LightboxSlide } from './components/ImageLightbox'
import { ItemCard } from './components/ItemCard'
import { SearchPalette } from './components/SearchPalette'
import { Sidebar } from './components/Sidebar'
import { SyncSettingsModal } from './components/SyncSettingsModal'
import { TasksFocusView } from './components/TasksFocusView'
import { ToastStack } from './components/ToastStack'
import { TopBar } from './components/TopBar'
import {
  loadSupabaseConfig,
  pullWorkspaceFromSupabase,
  pushWorkspaceToSupabase,
  type SupabaseConfig,
} from './services/storage/supabaseRepo'
import { UniversalSaveCard } from './components/UniversalSaveCard'
import { UniversalSaveModal } from './components/UniversalSaveModal'
import { resolveAssetUrl } from './data/assets'
import { QUICK_FILTER_ITEMS } from './data/navigation'
import { useColumnCount } from './hooks/useColumnCount'
import { usePinoraStore } from './hooks/usePinoraStore'
import { useTheme } from './hooks/useTheme'
import type {
  Board,
  CreateBoardInput,
  CreateItemInput,
  ItemFilter,
  ItemType,
  NavSection,
  PinItem,
  SortOption,
} from './types/pinora'
import {
  getBoardPreviewImages,
  getBoardStats,
  getWorkspaceStats,
} from './utils/boardMetrics'
import {
  detectFilePayload,
  detectTextPayload,
  ITEM_TYPE_META,
  suggestBoardForText,
} from './utils/contentDetector'

interface SaveModalState {
  open: boolean
  editingItem?: PinItem | null
  boardId?: string
  type?: ItemType
  initialText?: string
}

interface LightboxState {
  slides: LightboxSlide[]
  index: number
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false
  const tag = target.tagName
  return (
    tag === 'INPUT' ||
    tag === 'TEXTAREA' ||
    tag === 'SELECT' ||
    target.isContentEditable ||
    Boolean(target.closest('#universal-save-card'))
  )
}

export function App() {
  const store = usePinoraStore()
  const { isDark, toggleTheme, isPaper, toggleAesthetic } = useTheme()
  const { workspace, addItem, updateItem, pushToast } = store
  const [syncModalOpen, setSyncModalOpen] = useState(false)
  const [isCloudSynced, setIsCloudSynced] = useState(() => Boolean(loadSupabaseConfig()))
  const boardColumns = useColumnCount(3)
  const itemColumns = useColumnCount(4)

  const [activeNav, setActiveNav] = useState<NavSection>('home')
  const [activeFilter, setActiveFilter] = useState<ItemFilter>('all')
  const [activeCategory, setActiveCategory] = useState<string>('all')
  const [viewMode, setViewMode] = useState<'boards' | 'items'>('boards')
  const [sortBy, setSortBy] = useState<SortOption>('updated')
  const [searchQuery, setSearchQuery] = useState('')
  const [paletteQuery, setPaletteQuery] = useState('')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [paletteOpen, setPaletteOpen] = useState(false)

  const [boardFormOpen, setBoardFormOpen] = useState(false)
  const [editingBoard, setEditingBoard] = useState<Board | null>(null)
  const [selectedBoardId, setSelectedBoardId] = useState<string | null>(null)
  const [saveModal, setSaveModal] = useState<SaveModalState>({ open: false })
  const [lightbox, setLightbox] = useState<LightboxState>({ slides: [], index: -1 })
  const [confirmEmptyTrash, setConfirmEmptyTrash] = useState(false)
  const [windowDragging, setWindowDragging] = useState(false)

  const searchInputRef = useRef<HTMLInputElement>(null)
  const mainGridRef = useRef<HTMLDivElement>(null)
  const windowDragDepthRef = useRef(0)

  const boardMap = useMemo(
    () => new Map(workspace.boards.map((board) => [board.id, board])),
    [workspace.boards],
  )

  const activeBoards = useMemo(
    () => workspace.boards.filter((board) => board.status === 'active'),
    [workspace.boards],
  )

  const pinnedBoards = useMemo(
    () => activeBoards.filter((board) => board.pinned),
    [activeBoards],
  )

  const categories = useMemo(() => {
    const seen = new Set<string>()
    for (const board of activeBoards) {
      if (board.category.trim()) seen.add(board.category.trim())
    }
    return Array.from(seen)
  }, [activeBoards])

  const effectiveCategory =
    activeCategory === 'all' || categories.includes(activeCategory) ? activeCategory : 'all'

  const selectedBoard = useMemo(
    () => (selectedBoardId ? boardMap.get(selectedBoardId) ?? null : null),
    [boardMap, selectedBoardId],
  )

  const stats = useMemo(
    () => getWorkspaceStats(workspace.boards, workspace.items, workspace.storageQuotaMb),
    [workspace.boards, workspace.items, workspace.storageQuotaMb],
  )

  const savePayloadToBoard = useCallback(
    (boardId: string, payload: Awaited<ReturnType<typeof detectFilePayload>>) => {
      const board = boardMap.get(boardId)
      addItem(
        { boardId, ...payload },
        {
          boardName: board?.title,
          onOpen: board ? () => setSelectedBoardId(board.id) : undefined,
        },
      )
    },
    [addItem, boardMap],
  )

  const openImageLightbox = useCallback((clicked: PinItem, scopeItems: PinItem[]) => {
    const imageItems = scopeItems.filter((entry) => {
      const src = resolveAssetUrl(entry.thumbnailUrl)
      return Boolean(src) && (entry.type === 'image' || entry.id === clicked.id)
    })
    const slides: LightboxSlide[] = imageItems
      .map((entry) => ({
        src: resolveAssetUrl(entry.thumbnailUrl) ?? '',
        caption: entry.title,
      }))
      .filter((slide) => Boolean(slide.src))
    const foundIdx = imageItems.findIndex((entry) => entry.id === clicked.id)
    if (slides.length > 0) {
      setLightbox({ slides, index: Math.max(0, foundIdx) })
    }
  }, [])

  // Global keyboard shortcuts: Ctrl/Cmd + K and Escape
  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setPaletteQuery('')
        setPaletteOpen((prev) => !prev)
        return
      }
      if (event.key === 'Escape') {
        if (lightbox.slides.length > 0 && lightbox.index >= 0) {
          setLightbox({ slides: [], index: -1 })
        } else if (paletteOpen) {
          setPaletteOpen(false)
          setPaletteQuery('')
        } else if (saveModal.open) {
          setSaveModal({ open: false })
        } else if (boardFormOpen) {
          setBoardFormOpen(false)
        } else if (selectedBoardId) {
          setSelectedBoardId(null)
        } else if (mobileMenuOpen) {
          setMobileMenuOpen(false)
        }
      }
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [boardFormOpen, lightbox, mobileMenuOpen, paletteOpen, saveModal.open, selectedBoardId])

  // Global Ctrl+V paste anywhere outside inputs to capture immediately
  useEffect(() => {
    const handlePaste = async (event: ClipboardEvent) => {
      if (
        saveModal.open ||
        boardFormOpen ||
        paletteOpen ||
        isEditableElement(event.target)
      ) {
        return
      }

      const files = Array.from(event.clipboardData?.files ?? [])
      const text = event.clipboardData?.getData('text/plain')?.trim() ?? ''
      if (files.length === 0 && !text) return
      if (activeBoards.length === 0) return

      event.preventDefault()
      const openBoard = selectedBoardId ? boardMap.get(selectedBoardId) : null

      if (files.length > 0) {
        try {
          for (const file of files.slice(0, 5)) {
            const payload = await detectFilePayload(file)
            const target =
              openBoard && openBoard.status === 'active'
                ? openBoard
                : (suggestBoardForText(file.name, activeBoards)?.board ?? activeBoards[0])
            savePayloadToBoard(target.id, payload)
          }
        } catch (err) {
          pushToast({
            title: 'ไม่สามารถวางไฟล์จากคลิปบอร์ดได้',
            description: err instanceof Error ? err.message : undefined,
            tone: 'warning',
          })
        }
        return
      }

      const target =
        openBoard && openBoard.status === 'active'
          ? openBoard
          : (suggestBoardForText(text, activeBoards)?.board ?? activeBoards[0])
      savePayloadToBoard(target.id, detectTextPayload(text))
    }

    window.addEventListener('paste', handlePaste)
    return () => window.removeEventListener('paste', handlePaste)
  }, [
    activeBoards,
    boardFormOpen,
    boardMap,
    paletteOpen,
    pushToast,
    saveModal.open,
    savePayloadToBoard,
    selectedBoardId,
  ])

  // Global window drag-and-drop fallback (respects board cards, hero capture bar, and dropzone card)
  useEffect(() => {
    const hasFiles = (event: DragEvent) =>
      Array.from(event.dataTransfer?.types ?? []).includes('Files')
    const isInsideLocalDropzone = (event: DragEvent) =>
      event.target instanceof HTMLElement &&
      Boolean(
        event.target.closest(
          '#universal-save-card, #hero-quick-capture-form, [data-board-dropzone="true"]',
        ),
      )

    const resetDrag = () => {
      windowDragDepthRef.current = 0
      setWindowDragging(false)
    }

    const onDragEnter = (event: DragEvent) => {
      if (
        !hasFiles(event) ||
        selectedBoardId ||
        saveModal.open ||
        boardFormOpen ||
        isInsideLocalDropzone(event)
      ) {
        return
      }
      event.preventDefault()
      windowDragDepthRef.current += 1
      setWindowDragging(true)
    }

    const onDragLeave = (event: DragEvent) => {
      if (!hasFiles(event)) return
      windowDragDepthRef.current = Math.max(0, windowDragDepthRef.current - 1)
      if (windowDragDepthRef.current === 0) setWindowDragging(false)
    }

    const onDragOver = (event: DragEvent) => {
      if (
        !hasFiles(event) ||
        selectedBoardId ||
        saveModal.open ||
        boardFormOpen ||
        isInsideLocalDropzone(event)
      ) {
        return
      }
      event.preventDefault()
    }

    const onDrop = async (event: DragEvent) => {
      if (!hasFiles(event) || selectedBoardId || saveModal.open || boardFormOpen) {
        resetDrag()
        return
      }
      event.preventDefault()
      resetDrag()

      const files = Array.from(event.dataTransfer?.files ?? [])
      if (files.length === 0) return
      if (activeBoards.length === 0) {
        pushToast({ title: 'กรุณาสร้างบอร์ดก่อนวางไฟล์', tone: 'warning' })
        return
      }

      try {
        for (const file of files.slice(0, 5)) {
          const payload = await detectFilePayload(file)
          const target = suggestBoardForText(file.name, activeBoards)?.board ?? activeBoards[0]
          savePayloadToBoard(target.id, payload)
        }
      } catch (err) {
        pushToast({
          title: 'ไม่สามารถอ่านไฟล์ได้',
          description: err instanceof Error ? err.message : undefined,
          tone: 'warning',
        })
      }
    }

    window.addEventListener('dragenter', onDragEnter)
    window.addEventListener('dragleave', onDragLeave)
    window.addEventListener('dragover', onDragOver)
    window.addEventListener('drop', onDrop)
    window.addEventListener('dragend', resetDrag)
    return () => {
      window.removeEventListener('dragenter', onDragEnter)
      window.removeEventListener('dragleave', onDragLeave)
      window.removeEventListener('dragover', onDragOver)
      window.removeEventListener('drop', onDrop)
      window.removeEventListener('dragend', resetDrag)
    }
  }, [activeBoards, boardFormOpen, pushToast, saveModal.open, savePayloadToBoard, selectedBoardId])

  const normalizedQuery = searchQuery.trim().toLowerCase()
  const isBrowsingFilteredItems =
    (activeNav === 'home' || activeNav === 'boards') &&
    (activeFilter !== 'all' || viewMode === 'items')

  // Filtered & sorted boards
  const visibleBoards = useMemo(() => {
    const targetStatus =
      activeNav === 'archive' ? 'archived' : activeNav === 'trash' ? 'trashed' : 'active'
    let list = workspace.boards.filter((board) => board.status === targetStatus)

    if ((activeNav === 'home' || activeNav === 'boards') && effectiveCategory !== 'all') {
      list = list.filter((board) => board.category === effectiveCategory)
    }

    if (normalizedQuery) {
      list = list.filter((board) => {
        const directMatch = `${board.title} ${board.subtitle} ${board.category}`
          .toLowerCase()
          .includes(normalizedQuery)
        if (directMatch) return true
        return workspace.items.some(
          (item) =>
            item.boardId === board.id &&
            `${item.title} ${item.content ?? ''} ${item.domain ?? ''} ${item.tags.join(' ')}`
              .toLowerCase()
              .includes(normalizedQuery),
        )
      })
    }

    const sorted = [...list]
    sorted.sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title, 'th')
      if (sortBy === 'progress') {
        return (
          getBoardStats(b.id, workspace.items).progressPercent -
          getBoardStats(a.id, workspace.items).progressPercent
        )
      }
      if (sortBy === 'items') {
        return (
          getBoardStats(b.id, workspace.items).totalItems -
          getBoardStats(a.id, workspace.items).totalItems
        )
      }
      // Keep pinned boards gently prioritized when sorting by latest
      if (Boolean(a.pinned) !== Boolean(b.pinned)) return a.pinned ? -1 : 1
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
    })
    return sorted
  }, [activeNav, effectiveCategory, normalizedQuery, sortBy, workspace.boards, workspace.items])

  // Filtered items
  const visibleItems = useMemo(() => {
    const activeIds = new Set(activeBoards.map((b) => b.id))
    return workspace.items
      .filter((item) => {
        if (!activeIds.has(item.boardId)) return false
        if (activeFilter !== 'all' && item.type !== activeFilter) return false
        if (!normalizedQuery) return true
        return `${item.title} ${item.content ?? ''} ${item.domain ?? ''} ${item.fileName ?? ''} ${item.tags.join(' ')}`
          .toLowerCase()
          .includes(normalizedQuery)
      })
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
  }, [activeBoards, activeFilter, normalizedQuery, workspace.items])

  // Balanced Masonry columns for Boards + "+ Add New Card"
  type MasonryEntry = { kind: 'board'; board: Board } | { kind: 'add-card' }
  const masonryBoardCols = useMemo(() => {
    const cols: MasonryEntry[][] = Array.from({ length: boardColumns }, () => [])
    const heights = new Array<number>(boardColumns).fill(0)

    const estimateBoardWeight = (board: Board) => {
      const boardStats = getBoardStats(board.id, workspace.items)
      const coverWeight =
        board.layout === 'single-tall' ? 268 : board.layout === 'feature-left' ? 206 : 196
      const taskWeight = Math.min(3, boardStats.tasks.length) * 34
      return coverWeight + 126 + taskWeight
    }

    for (const board of visibleBoards) {
      let shortestIdx = 0
      for (let i = 1; i < boardColumns; i += 1) {
        if (heights[i] < heights[shortestIdx]) shortestIdx = i
      }
      cols[shortestIdx].push({ kind: 'board', board })
      heights[shortestIdx] += estimateBoardWeight(board)
    }

    const showAddCard =
      (activeNav === 'home' || activeNav === 'boards') &&
      !normalizedQuery &&
      effectiveCategory === 'all'
    if (showAddCard) {
      let shortestIdx = 0
      for (let i = 1; i < boardColumns; i += 1) {
        if (heights[i] < heights[shortestIdx]) shortestIdx = i
      }
      cols[shortestIdx].push({ kind: 'add-card' })
    }

    return cols
  }, [activeNav, boardColumns, effectiveCategory, normalizedQuery, visibleBoards, workspace.items])

  // Balanced Masonry columns for Items gallery
  const masonryItemCols = useMemo(() => {
    const cols: PinItem[][] = Array.from({ length: itemColumns }, () => [])
    visibleItems.forEach((item, idx) => {
      cols[idx % itemColumns].push(item)
    })
    return cols
  }, [itemColumns, visibleItems])

  const handleSelectNav = (nav: NavSection) => {
    setActiveNav(nav)
    setConfirmEmptyTrash(false)
    setActiveCategory('all')
    if (nav === 'home' || nav === 'boards') {
      setActiveFilter('all')
      setViewMode('boards')
    }
  }

  const handleSelectFilter = (filter: ItemFilter) => {
    if (activeNav === 'archive' || activeNav === 'trash') {
      setActiveNav('home')
    }
    setActiveFilter(filter)
    setViewMode(filter === 'all' ? 'boards' : 'items')
  }

  const handleBoardFormSubmit = (input: CreateBoardInput, editingId?: string) => {
    if (editingId) {
      store.updateBoard(editingId, input)
    } else {
      store.createBoard(input)
      setActiveNav('home')
      setActiveFilter('all')
      setActiveCategory('all')
      setViewMode('boards')
    }
  }

  const handleSaveModalSubmit = (input: CreateItemInput, editingItemId?: string) => {
    if (editingItemId) {
      updateItem(editingItemId, input)
      return
    }
    const board = boardMap.get(input.boardId)
    addItem(input, {
      boardName: board?.title,
      onOpen: board ? () => setSelectedBoardId(board.id) : undefined,
    })
  }

  const handleInlineAddTask = (boardId: string, title: string) => {
    const board = boardMap.get(boardId)
    addItem(
      {
        boardId,
        type: 'task',
        title,
        completed: false,
        sizeMb: 0.05,
        tags: [],
      },
      { boardName: board?.title },
    )
  }

  const handlePaletteSelectItem = (item: PinItem, board?: Board) => {
    if (item.type === 'image' && item.thumbnailUrl) {
      openImageLightbox(item, workspace.items)
      return
    }
    const targetBoard = board ?? boardMap.get(item.boardId)
    if (targetBoard) setSelectedBoardId(targetBoard.id)
  }

  const showHero = activeNav === 'home' && activeFilter === 'all' && !normalizedQuery

  const sectionHeading = (() => {
    if (activeNav === 'archive') return 'Archive'
    if (activeNav === 'trash') return 'Trash'
    if (activeFilter !== 'all') return ITEM_TYPE_META[activeFilter].label
    if (activeNav === 'boards') return 'My Boards'
    return viewMode === 'items' ? 'All Saved Items' : 'Visual Boards'
  })()

  return (
    <div className="min-h-dvh text-ink">
      {/* Global drag-and-drop overlay */}
      {windowDragging && (
        <div className="fixed inset-0 z-[65] flex items-center justify-center bg-[#f6f4fe]/80 p-6 backdrop-blur-md dark:bg-[#0e0b16]/82">
          <div className="glass-panel-strong flex max-w-md flex-col items-center rounded-[32px] border-2 border-dashed border-brand px-10 py-12 text-center">
            <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-brand text-white shadow-lg">
              <Upload className="h-7 w-7" />
            </div>
            <p className="mt-4 text-xl font-bold text-ink">วางไฟล์เพื่อบันทึกทันที</p>
            <p className="mt-1 text-sm text-ink-secondary">
              ระบบจะเลือกบอร์ดที่เหมาะสมให้ หรือจะลากไปวางบนการ์ดบอร์ดที่ต้องการโดยตรงก็ได้
            </p>
          </div>
        </div>
      )}

      {/* Floating Left Sidebar */}
      <Sidebar
        activeNav={activeNav}
        activeFilter={activeFilter}
        pinnedBoards={pinnedBoards}
        stats={stats}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onSelectNav={handleSelectNav}
        onSelectFilter={handleSelectFilter}
        onOpenBoard={(board) => setSelectedBoardId(board.id)}
        onNewBoard={() => {
          setEditingBoard(null)
          setBoardFormOpen(true)
        }}
        onExportBackup={store.exportWorkspaceJson}
        onImportBackup={(file) => void store.importWorkspaceJson(file)}
        onResetDemo={() => void store.resetDemoData()}
      />

      {/* Right Shell */}
      <div className="flex min-h-dvh flex-col pt-2.5 lg:pl-[272px] lg:pt-3">
        <TopBar
          searchQuery={searchQuery}
          searchInputRef={searchInputRef}
          isDark={isDark}
          onToggleTheme={toggleTheme}
          isPaper={isPaper}
          onToggleAesthetic={toggleAesthetic}
          isCloudSynced={isCloudSynced}
          onOpenSyncSettings={() => setSyncModalOpen(true)}
          onSearchChange={setSearchQuery}
          onOpenPalette={() => {
            setPaletteQuery('')
            setPaletteOpen(true)
          }}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onOpenQuickSave={() =>
            setSaveModal({
              open: true,
              type: activeFilter === 'all' ? undefined : activeFilter,
            })
          }
        />

        <main className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-5 px-3 pb-16 pt-4 sm:px-5 lg:px-7">
          {/* Sleek Hero Banner + Instant Smart Capture Bar on Home */}
          {showHero && (
            <HeroBanner
              boards={activeBoards}
              stats={stats}
              storageQuotaMb={workspace.storageQuotaMb}
              onJumpToBoards={() =>
                mainGridRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
              }
              onJumpToTasks={() => handleSelectFilter('task')}
              onQuickSave={savePayloadToBoard}
              onOpenDetailedSave={(initialText) => setSaveModal({ open: true, initialText })}
              onError={(message) => pushToast({ title: message, tone: 'warning' })}
            />
          )}

          {/* Compact page heading when Hero is hidden */}
          {!showHero && (
            <div
              className={`flex flex-wrap items-end justify-between gap-3 px-1 pt-1 ${
                activeFilter === 'task' && (activeNav === 'home' || activeNav === 'boards')
                  ? 'mx-auto w-full max-w-3xl'
                  : ''
              }`}
            >
              <div>
                <h1 className="text-2xl font-bold tracking-[-0.025em] text-ink">
                  {normalizedQuery ? `ผลการค้นหา "${searchQuery}"` : sectionHeading}
                </h1>
                <p className="mt-0.5 text-[13.5px] text-ink-secondary">
                  {activeNav === 'archive' &&
                    'บอร์ดที่พักเก็บไว้ชั่วคราว สามารถกู้คืนกลับมาใช้งานได้ทุกเมื่อ'}
                  {activeNav === 'trash' &&
                    'บอร์ดที่ลบไว้ชั่วคราว เลือกกู้คืนหรือลบถาวรเพื่อคืนพื้นที่'}
                  {(activeNav === 'home' || activeNav === 'boards') &&
                    (normalizedQuery
                      ? `พบ ${visibleBoards.length} บอร์ด และ ${visibleItems.length} รายการ`
                      : activeFilter !== 'all'
                        ? `แสดงเฉพาะ ${ITEM_TYPE_META[activeFilter].labelTh} จากบอร์ดทั้งหมด (${visibleItems.length} รายการ)`
                        : `จัดการทั้งหมด ${stats.activeBoards} บอร์ด และ ${stats.totalItems} ไอเทม`)}
                </p>
              </div>

              {activeNav === 'trash' && stats.trashedBoards > 0 && (
                <div>
                  {!confirmEmptyTrash ? (
                    <button
                      type="button"
                      onClick={() => setConfirmEmptyTrash(true)}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-rose-50 px-3.5 text-xs font-semibold text-rose-600 shadow-[inset_0_0_0_1px_rgba(225,29,72,0.2)] transition-colors hover:bg-rose-100 dark:bg-rose-500/15 dark:text-rose-300 dark:hover:bg-rose-500/25 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>ล้าง Trash ทั้งหมด</span>
                    </button>
                  ) : (
                    <div className="flex items-center gap-2 rounded-xl bg-rose-50 px-3 py-1.5 ring-1 ring-rose-200 dark:bg-rose-500/15 dark:ring-rose-400/25">
                      <span className="text-xs font-medium text-rose-700 dark:text-rose-200">ลบทั้งหมดถาวร?</span>
                      <button
                        type="button"
                        onClick={() => {
                          store.emptyTrash()
                          setConfirmEmptyTrash(false)
                        }}
                        className="rounded-lg bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white hover:bg-rose-700 cursor-pointer"
                      >
                        ยืนยัน
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmEmptyTrash(false)}
                        className="rounded-lg px-2 py-1 text-xs text-ink-secondary hover:bg-white dark:hover:bg-white/10 cursor-pointer"
                      >
                        ยกเลิก
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* Mobile Quick Filter ribbon */}
          {(activeNav === 'home' || activeNav === 'boards') && (
            <div className="-mx-3 flex items-center gap-1.5 overflow-x-auto px-3 pb-0.5 lg:hidden no-scrollbar">
              {QUICK_FILTER_ITEMS.map(({ id, label }) => {
                const active = activeFilter === id
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => handleSelectFilter(id)}
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                      active ? 'bg-brand text-white shadow-xs' : 'glass-panel text-ink-secondary'
                    }`}
                  >
                    <span>{label}</span>
                    <span className={`tabular-nums ${active ? 'text-violet-100' : 'text-ink-muted'}`}>
                      {stats.filterCounts[id]}
                    </span>
                  </button>
                )
              })}
            </div>
          )}

          {/* Toolbar + Category Filter Chips */}
          <div
            ref={mainGridRef}
            className={`flex flex-col gap-2.5 px-0.5 scroll-mt-20 md:flex-row md:items-center md:justify-between md:gap-3 ${
              activeFilter === 'task' && (activeNav === 'home' || activeNav === 'boards')
                ? 'mx-auto w-full max-w-3xl'
                : ''
            }`}
          >
            <div className="flex w-full min-w-0 items-center gap-2 overflow-x-auto pb-0.5 md:w-auto md:flex-1 md:pb-0 no-scrollbar">
              {!isBrowsingFilteredItems &&
              (activeNav === 'home' || activeNav === 'boards') &&
              !normalizedQuery &&
              categories.length > 1 ? (
                <div className="flex items-center gap-1.5" role="group" aria-label="กรองตามหมวดหมู่">
                  <button
                    type="button"
                    onClick={() => setActiveCategory('all')}
                    className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                      effectiveCategory === 'all'
                        ? 'bg-[#18122b] text-white shadow-xs dark:bg-white dark:text-[#141022]'
                        : 'bg-white/75 text-ink-secondary shadow-[inset_0_0_0_1px_rgba(124,58,237,0.1)] hover:bg-white hover:text-ink dark:bg-white/[0.06] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)] dark:hover:bg-white/[0.12]'
                    }`}
                  >
                    ทั้งหมด
                  </button>
                  {categories.map((cat) => {
                    const active = effectiveCategory === cat
                    return (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setActiveCategory(cat)}
                        className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                          active
                            ? 'bg-brand text-white shadow-xs'
                            : 'bg-white/75 text-ink-secondary shadow-[inset_0_0_0_1px_rgba(124,58,237,0.1)] hover:bg-white hover:text-brand-ink dark:bg-white/[0.06] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)] dark:hover:bg-white/[0.12]'
                        }`}
                      >
                        {cat}
                      </button>
                    )
                  })}
                </div>
              ) : (
                <>
                  {showHero && (
                    <h2 className="text-[17px] font-bold tracking-[-0.015em] text-ink">
                      {sectionHeading}
                    </h2>
                  )}
                  {activeFilter !== 'all' && (
                    <button
                      type="button"
                      onClick={() => handleSelectFilter('all')}
                      className="shrink-0 rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-ink transition-colors hover:bg-brand/25 cursor-pointer"
                    >
                      กลับไปดูบอร์ดทั้งหมด
                    </button>
                  )}
                  {normalizedQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="shrink-0 rounded-full bg-brand-soft px-3 py-1 text-xs font-semibold text-brand-ink transition-colors hover:bg-brand/25 cursor-pointer"
                    >
                      ล้างคำค้นหา
                    </button>
                  )}
                </>
              )}
            </div>

            <div className="flex w-full shrink-0 items-center justify-between gap-2 md:w-auto md:justify-end">
              {(activeNav === 'home' || activeNav === 'boards') && activeFilter === 'all' && (
                <div
                  className="inline-flex items-center rounded-xl bg-white/80 p-0.5 shadow-[inset_0_0_0_1px_rgba(124,58,237,0.1)] backdrop-blur-md dark:bg-white/[0.06] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)]"
                  role="group"
                  aria-label="รูปแบบการแสดงผล"
                >
                  <button
                    type="button"
                    onClick={() => setViewMode('boards')}
                    aria-pressed={viewMode === 'boards'}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                      viewMode === 'boards'
                        ? 'bg-brand-soft text-brand-ink'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" />
                    <span>Boards</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setViewMode('items')}
                    aria-pressed={viewMode === 'items'}
                    className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                      viewMode === 'items'
                        ? 'bg-brand-soft text-brand-ink'
                        : 'text-ink-muted hover:text-ink'
                    }`}
                  >
                    <List className="h-3.5 w-3.5" />
                    <span>Items</span>
                  </button>
                </div>
              )}

              {!isBrowsingFilteredItems && visibleBoards.length > 0 && (
                <label className="inline-flex h-8 items-center gap-1.5 rounded-xl bg-white/80 px-2.5 text-xs font-medium text-ink-secondary shadow-[inset_0_0_0_1px_rgba(124,58,237,0.1)] backdrop-blur-md dark:bg-white/[0.06] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)]">
                  <ArrowUpDown className="h-3.5 w-3.5 text-ink-muted" />
                  <select
                    aria-label="เรียงลำดับบอร์ด"
                    value={sortBy}
                    onChange={(event) => setSortBy(event.target.value as SortOption)}
                    className="ring-focus-only bg-transparent font-medium text-ink focus:outline-none cursor-pointer"
                  >
                    <option value="updated">อัปเดตล่าสุด</option>
                    <option value="title">ชื่อ A–Z</option>
                    <option value="progress">ความคืบหน้าสูงสุด</option>
                    <option value="items">ไอเทมมากสุด</option>
                  </select>
                </label>
              )}

              {isBrowsingFilteredItems && activeFilter !== 'task' && (
                <button
                  type="button"
                  onClick={() =>
                    setSaveModal({
                      open: true,
                      type: activeFilter === 'all' ? undefined : activeFilter,
                    })
                  }
                  className="btn-brand inline-flex h-8 items-center gap-1.5 rounded-xl px-3.5 text-xs font-semibold cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5 stroke-[2.5]" />
                  <span>เพิ่มการ์ด</span>
                </button>
              )}
            </div>
          </div>

          {/* Main Content Area */}
          {activeFilter === 'task' && (activeNav === 'home' || activeNav === 'boards') ? (
            <TasksFocusView
              tasks={visibleItems}
              boards={activeBoards}
              boardMap={boardMap}
              onToggleTask={store.toggleTask}
              onDeleteTask={store.deleteItem}
              onAddTask={handleInlineAddTask}
              onOpenBoard={(board) => setSelectedBoardId(board.id)}
            />
          ) : isBrowsingFilteredItems ? (
            visibleItems.length === 0 ? (
              <EmptyState
                icon={normalizedQuery ? SearchX : LayoutGrid}
                title={normalizedQuery ? 'ไม่พบรายการที่ตรงกับคำค้นหา' : 'ยังไม่มีรายการในหมวดนี้'}
                description={
                  normalizedQuery
                    ? 'ลองเปลี่ยนคำค้นหาหรือล้างตัวกรองเพื่อดูข้อมูลทั้งหมด'
                    : 'กดปุ่มด้านล่าง ลากวางไฟล์ หรือกด Ctrl+V เพื่อบันทึกได้ทันที'
                }
                actionLabel={normalizedQuery ? 'ล้างคำค้นหา' : '+ เพิ่มการ์ดใหม่'}
                onAction={() => {
                  if (normalizedQuery) {
                    setSearchQuery('')
                  } else {
                    setSaveModal({
                      open: true,
                      type: activeFilter === 'all' ? undefined : activeFilter,
                    })
                  }
                }}
              />
            ) : (
              /* True Pinterest-style Masonry for Items Gallery (preserves portrait aspect ratios) */
              <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                {masonryItemCols.map((column, colIdx) => (
                  <div key={colIdx} className="flex min-w-0 flex-col gap-4">
                    {column.map((item) => (
                      <ItemCard
                        key={item.id}
                        item={item}
                        board={boardMap.get(item.boardId)}
                        allBoards={activeBoards}
                        onToggleTask={store.toggleTask}
                        onEdit={(entry) => setSaveModal({ open: true, editingItem: entry })}
                        onMove={store.moveItem}
                        onDelete={store.deleteItem}
                        onOpenBoard={(board) => setSelectedBoardId(board.id)}
                        onPreviewImage={(clicked) => openImageLightbox(clicked, visibleItems)}
                      />
                    ))}
                  </div>
                ))}
              </div>
            )
          ) : visibleBoards.length === 0 && !(activeNav === 'home' || activeNav === 'boards') ? (
            <EmptyState
              icon={activeNav === 'archive' ? Archive : Trash2}
              title={activeNav === 'archive' ? 'ยังไม่มีบอร์ดใน Archive' : 'Trash ว่างเปล่า'}
              description={
                activeNav === 'archive'
                  ? 'เมื่อเก็บพักบอร์ดที่ทำเสร็จแล้ว บอร์ดเหล่านั้นจะมาอยู่ที่นี่'
                  : 'บอร์ดที่คุณย้ายมาที่ Trash จะถูกเก็บไว้ที่นี่ชั่วคราวก่อนลบถาวร'
              }
            />
          ) : visibleBoards.length === 0 && normalizedQuery ? (
            <EmptyState
              icon={SearchX}
              title={`ไม่พบบอร์ดที่ตรงกับ "${searchQuery}"`}
              description="ลองค้นด้วยคำอื่น หรือล้างคำค้นหาเพื่อกลับไปดูบอร์ดทั้งหมด"
              actionLabel="ล้างคำค้นหา"
              onAction={() => setSearchQuery('')}
            />
          ) : (
            <div className="space-y-8">
              {/* Responsive Balanced Masonry Board Columns */}
              <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2 xl:grid-cols-3">
                {masonryBoardCols.map((column, colIdx) => (
                  <div key={colIdx} className="flex min-w-0 flex-col gap-5">
                    {column.map((entry) =>
                      entry.kind === 'board' ? (
                        <BoardCard
                          key={entry.board.id}
                          board={entry.board}
                          stats={getBoardStats(entry.board.id, workspace.items)}
                          previewImages={getBoardPreviewImages(entry.board, workspace.items)}
                          onOpen={(board) => setSelectedBoardId(board.id)}
                          onEdit={(board) => {
                            setEditingBoard(board)
                            setBoardFormOpen(true)
                          }}
                          onTogglePin={store.togglePinBoard}
                          onQuickAddItem={(board) =>
                            setSaveModal({ open: true, boardId: board.id })
                          }
                          onDropPayload={(board, payload) => savePayloadToBoard(board.id, payload)}
                          onArchive={store.archiveBoard}
                          onRestore={store.restoreBoard}
                          onTrash={store.trashBoard}
                          onDeleteForever={store.deleteBoardPermanently}
                          onToggleTask={store.toggleTask}
                          onInlineAddTask={(board, title) => handleInlineAddTask(board.id, title)}
                          onError={(message) => pushToast({ title: message, tone: 'warning' })}
                        />
                      ) : (
                        <UniversalSaveCard
                          key="universal-save-card"
                          boards={activeBoards}
                          onOpenModal={(initial) =>
                            setSaveModal({
                              open: true,
                              boardId: initial?.boardId,
                              initialText: initial?.text,
                            })
                          }
                          onInstantSave={savePayloadToBoard}
                          onError={(message) => pushToast({ title: message, tone: 'warning' })}
                        />
                      ),
                    )}
                  </div>
                ))}
              </div>

              {/* Matching individual items directly during global search */}
              {normalizedQuery &&
                visibleItems.length > 0 &&
                (activeNav === 'home' || activeNav === 'boards') && (
                  <section className="space-y-3 border-t border-line pt-6">
                    <h2 className="text-base font-bold text-ink">
                      รายการที่ตรงกับคำค้นหา ({visibleItems.length})
                    </h2>
                    <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                      {visibleItems.map((item) => (
                        <ItemCard
                          key={item.id}
                          item={item}
                          board={boardMap.get(item.boardId)}
                          allBoards={activeBoards}
                          naturalAspect={false}
                          onToggleTask={store.toggleTask}
                          onEdit={(entry) => setSaveModal({ open: true, editingItem: entry })}
                          onMove={store.moveItem}
                          onDelete={store.deleteItem}
                          onOpenBoard={(board) => setSelectedBoardId(board.id)}
                          onPreviewImage={(clicked) => openImageLightbox(clicked, visibleItems)}
                        />
                      ))}
                    </div>
                  </section>
                )}
            </div>
          )}
        </main>
      </div>

      {/* Modals & Overlays */}
      <SearchPalette
        open={paletteOpen}
        query={paletteQuery}
        isDark={isDark}
        boards={workspace.boards}
        items={workspace.items}
        onQueryChange={setPaletteQuery}
        onClose={() => {
          setPaletteOpen(false)
          setPaletteQuery('')
        }}
        onSelectBoard={(board) => setSelectedBoardId(board.id)}
        onSelectItem={handlePaletteSelectItem}
        onQuickSaveText={(boardId, text) => savePayloadToBoard(boardId, detectTextPayload(text))}
        onCreateBoard={() => {
          setEditingBoard(null)
          setBoardFormOpen(true)
        }}
        onOpenSaveModal={() => setSaveModal({ open: true })}
        onOpenTasks={() => handleSelectFilter('task')}
        onToggleTheme={toggleTheme}
        onExportBackup={store.exportWorkspaceJson}
      />

      <BoardDetailModal
        board={selectedBoard}
        allBoards={activeBoards}
        items={workspace.items}
        onClose={() => setSelectedBoardId(null)}
        onEditBoard={(board) => {
          setEditingBoard(board)
          setBoardFormOpen(true)
        }}
        onTogglePin={store.togglePinBoard}
        onArchiveBoard={store.archiveBoard}
        onRestoreBoard={store.restoreBoard}
        onTrashBoard={store.trashBoard}
        onOpenAddItem={(board, type) => setSaveModal({ open: true, boardId: board.id, type })}
        onEditItem={(item) => setSaveModal({ open: true, editingItem: item })}
        onMoveItem={store.moveItem}
        onQuickSave={savePayloadToBoard}
        onToggleTask={store.toggleTask}
        onDeleteItem={store.deleteItem}
        onPreviewImage={openImageLightbox}
        onError={(message) => pushToast({ title: message, tone: 'warning' })}
      />

      <BoardFormModal
        open={boardFormOpen}
        editingBoard={editingBoard}
        onClose={() => setBoardFormOpen(false)}
        onSubmit={handleBoardFormSubmit}
      />

      <UniversalSaveModal
        open={saveModal.open}
        boards={activeBoards}
        editingItem={saveModal.editingItem}
        defaultBoardId={saveModal.boardId}
        defaultType={saveModal.type}
        initialText={saveModal.initialText}
        onClose={() => setSaveModal({ open: false })}
        onSave={handleSaveModalSubmit}
        onCreateBoard={(title) =>
          store.createBoard({
            title,
            subtitle: '',
            category: 'Personal',
            accent: 'violet',
            layout: 'single-wide',
            coverImages: ['asset:ideas-glass'],
          })
        }
      />

      <ImageLightbox
        slides={lightbox.slides}
        index={lightbox.index}
        onIndexChange={(nextIndex) => setLightbox((prev) => ({ ...prev, index: nextIndex }))}
        onClose={() => setLightbox({ slides: [], index: -1 })}
      />

      {/* Mobile Quick Capture Floating Action Button */}
      <button
        id="mobile-quick-capture-fab"
        type="button"
        onClick={() =>
          setSaveModal({
            open: true,
            type: activeFilter === 'all' ? undefined : activeFilter,
          })
        }
        aria-label="เพิ่มการ์ดหรือโน้ตด่วน"
        className="btn-brand fixed bottom-5 right-5 z-30 flex h-14 w-14 items-center justify-center rounded-full text-white shadow-xl sm:hidden cursor-pointer"
      >
        <Plus className="h-6 w-6" />
      </button>

      <SyncSettingsModal
        isOpen={syncModalOpen}
        onClose={() => setSyncModalOpen(false)}
        onTestAndSave={async (cfg: SupabaseConfig) => {
          await pushWorkspaceToSupabase(cfg, workspace)
          setIsCloudSynced(true)
          pushToast({ title: 'เชื่อมต่อและอัปโหลดขึ้น Supabase สำเร็จ' })
        }}
        onPullFromCloud={async () => {
          const cfg = loadSupabaseConfig()
          if (!cfg) return
          const remote = await pullWorkspaceFromSupabase(cfg)
          if (!remote) {
            pushToast({ title: 'ยังไม่พบข้อมูลใน Workspace นี้บน Cloud' })
            return
          }
          const file = new File([JSON.stringify(remote)], 'supabase-sync.json', {
            type: 'application/json',
          })
          await store.importWorkspaceJson(file)
          pushToast({ title: 'ดึงข้อมูลจาก Supabase สำเร็จ' })
        }}
        onPushToCloud={async () => {
          const cfg = loadSupabaseConfig()
          if (!cfg) return
          await pushWorkspaceToSupabase(cfg, workspace)
          pushToast({ title: 'อัปโหลดข้อมูลขึ้น Supabase สำเร็จ' })
        }}
        onDisconnect={() => {
          setIsCloudSynced(false)
          pushToast({ title: 'ยกเลิกการเชื่อมต่อ Supabase แล้ว' })
        }}
      />

      <ToastStack toasts={store.toasts} onDismiss={store.dismissToast} />
    </div>
  )
}

export default App
