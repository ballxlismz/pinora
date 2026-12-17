import { BookOpen, Check, Cloud, Menu, Moon, Plus, Search, Sparkles, Sun, X } from 'lucide-react'
import { useState, type RefObject } from 'react'
import { PinoraLogo } from './PinoraLogo'

interface TopBarProps {
  searchQuery: string
  searchInputRef: RefObject<HTMLInputElement | null>
  isDark: boolean
  onToggleTheme: () => void
  isPaper: boolean
  onToggleAesthetic: () => void
  isCloudSynced: boolean
  onOpenSyncSettings: () => void
  onSearchChange: (value: string) => void
  onOpenPalette: () => void
  onOpenMobileMenu: () => void
  onOpenQuickSave: () => void
}

export function TopBar({
  searchQuery,
  searchInputRef,
  isDark,
  onToggleTheme,
  isPaper,
  onToggleAesthetic,
  isCloudSynced,
  onOpenSyncSettings,
  onSearchChange,
  onOpenPalette,
  onOpenMobileMenu,
  onOpenQuickSave,
}: TopBarProps) {
  const [isMac] = useState(
    () => typeof navigator !== 'undefined' && /Mac|iPhone|iPad/i.test(navigator.userAgent),
  )

  return (
    <header className="sticky top-2.5 z-30 mx-auto w-full max-w-[1440px] px-3 sm:px-5 lg:top-3 lg:px-7">
      <div className="glass-topbar flex h-14 items-center justify-between gap-2 rounded-[22px] px-2.5 sm:gap-2.5 sm:px-3.5">
        {/* Left: mobile menu + compact logo */}
        <div className="flex items-center gap-1.5 lg:hidden">
          <button
            id="mobile-menu-btn"
            type="button"
            onClick={onOpenMobileMenu}
            className="inline-flex h-9 w-9 items-center justify-center rounded-xl text-ink-secondary transition-colors hover:bg-brand-soft hover:text-brand-ink cursor-pointer"
            aria-label="เปิดเมนู"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="hidden sm:block">
            <PinoraLogo compact />
          </div>
        </div>

        {/* Center/Main: Real-time Global Search supporting Ctrl + K */}
        <div className="relative flex-1 max-w-xl">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-muted"
            aria-hidden="true"
          />
          <input
            ref={searchInputRef}
            id="global-search-input"
            type="search"
            value={searchQuery}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="ค้นหาบอร์ด ลิงก์ รูปภาพ ไฟล์ โน้ต..."
            aria-label="ค้นหาข้อมูลทั้งหมดใน Pinora"
            className="ring-focus-only h-9 w-full rounded-xl bg-white/75 pl-9 pr-8 sm:pr-20 text-[13.5px] text-ink placeholder:text-ink-muted shadow-[inset_0_0_0_1px_rgba(124,58,237,0.09)] transition-all focus:bg-white focus:shadow-[inset_0_0_0_1.5px_rgba(124,58,237,0.42),0_0_0_4px_rgba(124,58,237,0.08)] focus:outline-none dark:bg-white/[0.06] dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.09)] dark:focus:bg-white/[0.1] dark:focus:shadow-[inset_0_0_0_1.5px_rgba(167,139,250,0.5),0_0_0_4px_rgba(139,92,246,0.16)] [&::-webkit-search-cancel-button]:hidden"
          />
          <div className="absolute right-1.5 top-1/2 flex -translate-y-1/2 items-center gap-1">
            {searchQuery && (
              <button
                type="button"
                onClick={() => onSearchChange('')}
                className="inline-flex h-6 w-6 items-center justify-center rounded-lg text-ink-muted hover:bg-brand-soft hover:text-ink cursor-pointer"
                aria-label="ล้างคำค้นหา"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              id="open-command-palette-btn"
              type="button"
              onClick={onOpenPalette}
              title="เปิดหน้าต่างค้นหาด่วน (Ctrl + K)"
              className="hidden sm:inline-flex items-center gap-0.5 rounded-lg bg-brand-mist px-1.5 py-0.5 text-[11px] font-semibold text-ink-secondary shadow-[inset_0_0_0_1px_rgba(124,58,237,0.12)] transition-colors hover:bg-brand-soft hover:text-brand-ink dark:shadow-[inset_0_0_0_1px_rgba(255,255,255,0.1)] cursor-pointer"
            >
              <kbd className="font-sans">{isMac ? '⌘' : 'Ctrl'}</kbd>
              <span>+</span>
              <kbd className="font-sans">K</kbd>
            </button>
          </div>
        </div>

        {/* Right: Saved status + Cloud Sync + Aesthetic + Theme toggle + Quick Save button */}
        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <span className="hidden md:inline-flex items-center gap-1 rounded-full px-2 py-1 text-[11.5px] font-medium text-ink-muted">
            <Check className="h-3.5 w-3.5 text-emerald-500 stroke-[2.5]" />
            <span>บันทึกแล้ว</span>
          </span>

          <button
            id="cloud-sync-btn"
            type="button"
            onClick={onOpenSyncSettings}
            aria-label="ตั้งค่าซิงก์ข้อมูล Supabase"
            title={isCloudSynced ? 'เชื่อมต่อ Supabase แล้ว' : 'เชื่อมต่อ Supabase เพื่อซิงก์ข้ามเครื่อง'}
            className="btn-glass relative inline-flex h-9 w-9 items-center justify-center rounded-xl text-ink-secondary cursor-pointer"
          >
            <Cloud className="h-4 w-4" />
            {isCloudSynced && (
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-emerald-500 ring-2 ring-surface" />
            )}
          </button>

          <button
            id="aesthetic-toggle-btn"
            type="button"
            onClick={onToggleAesthetic}
            aria-label={isPaper ? 'สลับเป็นธีม Luminous Glass' : 'สลับเป็นธีม Warm Paper'}
            title={isPaper ? 'ธีม: Warm Paper (คลิกเพื่อเปลี่ยนเป็น Glass)' : 'ธีม: Luminous Glass (คลิกเพื่อเปลี่ยนเป็น Warm Paper)'}
            aria-pressed={isPaper}
            className="btn-glass inline-flex h-9 w-9 items-center justify-center rounded-xl text-ink-secondary cursor-pointer"
          >
            {isPaper ? <BookOpen className="h-4 w-4 text-brand-ink" /> : <Sparkles className="h-4 w-4" />}
          </button>

          <button
            id="theme-toggle-btn"
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? 'สลับเป็นโหมดสว่าง' : 'สลับเป็นโหมดมืด'}
            title={isDark ? 'โหมดสว่าง (Light Mode)' : 'โหมดมืด (Dark Mode)'}
            aria-pressed={isDark}
            className="btn-glass inline-flex h-9 w-9 items-center justify-center rounded-xl text-ink-secondary cursor-pointer"
          >
            {isDark ? (
              <Sun className="h-4 w-4 text-amber-300 transition-transform duration-300 hover:rotate-45" />
            ) : (
              <Moon className="h-4 w-4 text-brand transition-transform duration-300 hover:-rotate-12" />
            )}
          </button>

          <button
            id="topbar-quick-save-btn"
            type="button"
            onClick={onOpenQuickSave}
            className="btn-glass inline-flex h-9 items-center gap-1.5 rounded-xl px-2.5 sm:px-3 text-[13px] font-semibold cursor-pointer"
            aria-label="เพิ่มการ์ดแบบละเอียด"
          >
            <Plus className="h-4 w-4 text-brand-ink stroke-[2.5]" />
            <span className="hidden sm:inline">Quick Save</span>
          </button>
        </div>
      </div>
    </header>
  )
}
