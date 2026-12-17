import {
  Archive,
  Download,
  Home,
  LayoutGrid,
  Pin,
  Plus,
  RotateCcw,
  Trash2,
  Upload,
  X,
} from 'lucide-react'
import { useRef, useState } from 'react'
import { resolveAssetUrl } from '../data/assets'
import { QUICK_FILTER_ITEMS } from '../data/navigation'
import type { Board, ItemFilter, NavSection } from '../types/pinora'
import type { WorkspaceStats } from '../utils/boardMetrics'
import { PinoraLogo } from './PinoraLogo'

interface SidebarProps {
  activeNav: NavSection
  activeFilter: ItemFilter
  pinnedBoards: Board[]
  stats: WorkspaceStats
  mobileOpen: boolean
  onCloseMobile: () => void
  onSelectNav: (nav: NavSection) => void
  onSelectFilter: (filter: ItemFilter) => void
  onOpenBoard: (board: Board) => void
  onNewBoard: () => void
  onExportBackup: () => void
  onImportBackup: (file: File) => void
  onResetDemo: () => void
}

const NAV_ITEMS: Array<{ id: NavSection; label: string; icon: typeof Home }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'boards', label: 'My Boards', icon: LayoutGrid },
  { id: 'archive', label: 'Archive', icon: Archive },
  { id: 'trash', label: 'Trash', icon: Trash2 },
]

export function Sidebar({
  activeNav,
  activeFilter,
  pinnedBoards,
  stats,
  mobileOpen,
  onCloseMobile,
  onSelectNav,
  onSelectFilter,
  onOpenBoard,
  onNewBoard,
  onExportBackup,
  onImportBackup,
  onResetDemo,
}: SidebarProps) {
  const [confirmReset, setConfirmReset] = useState(false)
  const importInputRef = useRef<HTMLInputElement>(null)

  const handleNavClick = (nav: NavSection) => {
    onSelectNav(nav)
    onCloseMobile()
  }

  const handleFilterClick = (filter: ItemFilter) => {
    onSelectFilter(filter)
    onCloseMobile()
  }

  const sidebarContent = (
    <div className="flex h-full flex-col px-3.5 py-4">
      {/* Brand header */}
      <div className="flex items-center justify-between px-1.5 pt-0.5">
        <PinoraLogo
          onClick={() => {
            onSelectNav('home')
            onSelectFilter('all')
            onCloseMobile()
          }}
        />
        <button
          type="button"
          onClick={onCloseMobile}
          className="inline-flex h-8 w-8 items-center justify-center rounded-xl text-ink-secondary transition-colors hover:bg-brand-soft hover:text-brand-ink lg:hidden cursor-pointer"
          aria-label="ปิดเมนูด้านข้าง"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Primary CTA */}
      <button
        id="sidebar-new-board-btn"
        type="button"
        onClick={() => {
          onNewBoard()
          onCloseMobile()
        }}
        className="btn-brand mt-5 flex h-10 w-full items-center justify-center gap-2 rounded-2xl px-4 text-[13.5px] font-semibold cursor-pointer"
      >
        <Plus className="h-4 w-4 stroke-[2.5]" />
        <span>New Board</span>
      </button>

      {/* Scrollable Navigation */}
      <div className="mt-5 flex-1 space-y-5 overflow-y-auto pr-0.5">
        <nav aria-label="เมนูหลัก" className="space-y-0.5">
          {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
            const isActive =
              activeNav === id && (id === 'archive' || id === 'trash' || activeFilter === 'all')
            const count =
              id === 'boards'
                ? stats.activeBoards
                : id === 'archive'
                  ? stats.archivedBoards
                  : id === 'trash'
                    ? stats.trashedBoards
                    : undefined

            return (
              <button
                key={id}
                id={`nav-${id}-btn`}
                type="button"
                onClick={() => handleNavClick(id)}
                aria-current={isActive ? 'page' : undefined}
                className={`group flex w-full items-center justify-between rounded-xl px-3 py-2 text-[13.5px] transition-all cursor-pointer ${
                  isActive
                    ? 'bg-brand-soft font-semibold text-brand-ink shadow-[inset_0_1px_0_rgba(255,255,255,0.9)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]'
                    : 'font-medium text-ink-secondary hover:bg-brand-mist hover:text-ink'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon
                    className={`h-[17px] w-[17px] transition-colors ${
                      isActive ? 'text-brand-ink' : 'text-ink-muted group-hover:text-brand-ink'
                    }`}
                  />
                  <span>{label}</span>
                </span>
                {typeof count === 'number' && count > 0 && (
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] tabular-nums ${
                      isActive
                        ? 'bg-white/90 font-semibold text-brand-ink dark:bg-white/10'
                        : id === 'trash'
                          ? 'bg-rose-50 font-medium text-rose-600 dark:bg-rose-500/20 dark:text-rose-300'
                          : 'bg-violet-100/70 text-ink-secondary dark:bg-white/[0.08]'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            )
          })}
        </nav>

        {/* Pinned Boards Quick Access */}
        {pinnedBoards.length > 0 && (
          <div>
            <p className="mb-1.5 flex items-center gap-1.5 px-3 text-[10.5px] font-bold uppercase tracking-[0.09em] text-ink-muted">
              <Pin className="h-3 w-3 text-brand-ink/80" />
              <span>Pinned</span>
            </p>
            <div className="space-y-0.5">
              {pinnedBoards.slice(0, 5).map((board) => {
                const thumb = resolveAssetUrl(board.coverImages[0])
                return (
                  <button
                    key={board.id}
                    type="button"
                    onClick={() => {
                      onOpenBoard(board)
                      onCloseMobile()
                    }}
                    className="group flex w-full items-center gap-2.5 rounded-xl px-2.5 py-1.5 text-left text-[13px] font-medium text-ink-secondary transition-colors hover:bg-brand-mist hover:text-ink cursor-pointer"
                  >
                    <span className="h-6 w-6 shrink-0 overflow-hidden rounded-lg bg-brand-soft ring-1 ring-black/5 dark:ring-white/10">
                      {thumb && (
                        <img
                          src={thumb}
                          alt=""
                          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-110"
                        />
                      )}
                    </span>
                    <span className="truncate">{board.title}</span>
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* Quick Filters */}
        <div>
          <p className="mb-1.5 px-3 text-[10.5px] font-bold uppercase tracking-[0.09em] text-ink-muted">
            Quick Filters
          </p>
          <nav aria-label="ตัวกรองตามประเภท" className="space-y-0.5">
            {QUICK_FILTER_ITEMS.map(({ id, label, icon: Icon }) => {
              const isActive =
                (activeNav === 'home' || activeNav === 'boards') && activeFilter === id
              const count = stats.filterCounts[id]

              return (
                <button
                  key={id}
                  id={`filter-${id}-btn`}
                  type="button"
                  onClick={() => handleFilterClick(id)}
                  aria-pressed={isActive}
                  className={`group flex w-full items-center justify-between rounded-xl px-3 py-1.5 text-[13px] transition-all cursor-pointer ${
                    isActive
                      ? 'bg-white font-semibold text-brand-ink shadow-[0_4px_14px_-8px_rgba(124,58,237,0.38),0_0_0_1px_rgba(124,58,237,0.14)] dark:bg-white/[0.08] dark:shadow-[0_0_0_1px_rgba(167,139,250,0.28)]'
                      : 'font-medium text-ink-secondary hover:bg-brand-mist hover:text-ink'
                  }`}
                >
                  <span className="flex items-center gap-2.5">
                    <Icon
                      className={`h-4 w-4 transition-colors ${
                        isActive ? 'text-brand-ink' : 'text-ink-muted group-hover:text-brand-ink'
                      }`}
                    />
                    <span>{label}</span>
                  </span>
                  <span
                    className={`min-w-[22px] rounded-full px-1.5 py-0.5 text-center text-[11px] tabular-nums ${
                      isActive
                        ? 'bg-brand-soft font-semibold text-brand-ink'
                        : 'text-ink-muted group-hover:text-ink-secondary'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              )
            })}
          </nav>
        </div>
      </div>

      {/* Subtle backup & reset footer */}
      <div className="mt-3 border-t border-line pt-3">
        {!confirmReset ? (
          <div className="flex items-center justify-between gap-1 px-1">
            <div className="flex items-center gap-0.5">
              <button
                type="button"
                onClick={onExportBackup}
                title="ส่งออกไฟล์สำรองข้อมูล (JSON)"
                aria-label="ส่งออกไฟล์สำรองข้อมูล JSON"
                className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[11.5px] font-medium text-ink-muted transition-colors hover:bg-brand-soft hover:text-brand-ink cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                <span>สำรอง</span>
              </button>
              <button
                type="button"
                onClick={() => importInputRef.current?.click()}
                title="นำเข้าไฟล์สำรองข้อมูล (JSON)"
                aria-label="นำเข้าไฟล์สำรองข้อมูล JSON"
                className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[11.5px] font-medium text-ink-muted transition-colors hover:bg-brand-soft hover:text-brand-ink cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                <span>นำเข้า</span>
              </button>
              <input
                ref={importInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(event) => {
                  const file = event.target.files?.[0]
                  if (file) onImportBackup(file)
                  event.target.value = ''
                }}
              />
            </div>

            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex h-8 items-center gap-1 rounded-lg px-2 text-[11.5px] font-medium text-ink-muted transition-colors hover:bg-brand-soft hover:text-brand-ink cursor-pointer"
              title="คืนค่าบอร์ดตัวอย่างเริ่มต้น"
            >
              <RotateCcw className="h-3 w-3" />
              <span>รีเซ็ต</span>
            </button>
          </div>
        ) : (
          <div className="flex items-center justify-between gap-2 rounded-xl bg-brand-mist px-2.5 py-1.5 text-xs">
            <span className="font-medium text-ink-secondary">คืนค่าตัวอย่าง?</span>
            <span className="inline-flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  onResetDemo()
                  setConfirmReset(false)
                }}
                className="rounded-lg bg-brand px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-brand-hover cursor-pointer"
              >
                ยืนยัน
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-lg px-2 py-1 text-[11px] text-ink-secondary hover:bg-white/80 dark:hover:bg-white/10 cursor-pointer"
              >
                ยกเลิก
              </button>
            </span>
          </div>
        )}
      </div>
    </div>
  )

  return (
    <>
      {/* Floating crystalline desktop rail */}
      <aside className="glass-rail hidden lg:fixed lg:inset-y-3 lg:left-3 lg:z-30 lg:block lg:w-[258px] lg:rounded-[28px]">
        {sidebarContent}
      </aside>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="เมนูนำทาง Pinora"
        >
          <div
            className="animate-fade-in fixed inset-0 bg-[#120d21]/30 backdrop-blur-xs dark:bg-black/65"
            onClick={onCloseMobile}
          />
          <aside className="glass-panel-strong fixed inset-y-2.5 left-2.5 w-[278px] max-w-[85vw] rounded-[26px]">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  )
}
