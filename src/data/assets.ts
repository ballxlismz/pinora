import heroBg from '../assets/hero-bg.jpg'
import homeSetup from '../assets/home-setup.jpg'
import ideasGlass from '../assets/ideas-glass.jpg'
import ideasPrism from '../assets/ideas-prism.jpg'
import matchaLatte from '../assets/matcha-latte.jpg'
import readingCorner from '../assets/reading-corner.jpg'
import studyBooks from '../assets/study-books.jpg'
import studyCoffee from '../assets/study-coffee.jpg'
import travelCafe from '../assets/travel-cafe.jpg'
import travelKyoto from '../assets/travel-kyoto.jpg'
import workDesk from '../assets/work-desk.jpg'
import workNotes from '../assets/work-notes.jpg'
import type { BoardAccent } from '../types/pinora'

export const HERO_BANNER_IMAGE = heroBg

export const ASSET_MAP: Record<string, string> = {
  'asset:ideas-glass': ideasGlass,
  'asset:ideas-prism': ideasPrism,
  'asset:work-desk': workDesk,
  'asset:work-notes': workNotes,
  'asset:study-books': studyBooks,
  'asset:study-coffee': studyCoffee,
  'asset:travel-kyoto': travelKyoto,
  'asset:travel-cafe': travelCafe,
  'asset:home-setup': homeSetup,
  'asset:matcha-latte': matchaLatte,
  'asset:reading-corner': readingCorner,
}

export interface CoverPreset {
  key: string
  label: string
  src: string
}

export const COVER_PRESETS: CoverPreset[] = [
  { key: 'asset:ideas-glass', label: 'Lavender Glass', src: ideasGlass },
  { key: 'asset:work-desk', label: 'Creative Desk', src: workDesk },
  { key: 'asset:study-books', label: 'Study Corner', src: studyBooks },
  { key: 'asset:travel-kyoto', label: 'Kyoto Spring', src: travelKyoto },
  { key: 'asset:home-setup', label: 'Lilac Setup', src: homeSetup },
  { key: 'asset:matcha-latte', label: 'Cafe Drinks', src: matchaLatte },
  { key: 'asset:work-notes', label: 'Color Swatches', src: workNotes },
  { key: 'asset:ideas-prism', label: 'Glass Prism', src: ideasPrism },
  { key: 'asset:travel-cafe', label: 'Sunlit Cafe', src: travelCafe },
  { key: 'asset:study-coffee', label: 'Sketchbook', src: studyCoffee },
  { key: 'asset:reading-corner', label: 'Reading Nook', src: readingCorner },
]

/**
 * Resolves either a compact built-in asset token ("asset:...") or a user-provided
 * URL / base64 data URL so localStorage stays lean and Vite asset hashes remain stable.
 */
export function resolveAssetUrl(value?: string): string | undefined {
  if (!value) return undefined
  if (value.startsWith('asset:')) {
    return ASSET_MAP[value]
  }
  return value
}

export const BOARD_ACCENTS: Record<BoardAccent['id'], BoardAccent> = {
  violet: {
    id: 'violet',
    label: 'Violet',
    badgeBg: 'bg-violet-100/90 dark:bg-violet-500/20',
    badgeText: 'text-violet-700 dark:text-violet-300',
    dot: 'bg-violet-600 dark:bg-violet-400',
  },
  periwinkle: {
    id: 'periwinkle',
    label: 'Periwinkle',
    badgeBg: 'bg-indigo-100/85 dark:bg-indigo-500/20',
    badgeText: 'text-indigo-700 dark:text-indigo-300',
    dot: 'bg-indigo-500 dark:bg-indigo-400',
  },
  blush: {
    id: 'blush',
    label: 'Blush',
    badgeBg: 'bg-pink-100/85 dark:bg-pink-500/20',
    badgeText: 'text-pink-700 dark:text-pink-300',
    dot: 'bg-pink-500 dark:bg-pink-400',
  },
  lilac: {
    id: 'lilac',
    label: 'Lilac',
    badgeBg: 'bg-purple-100/85 dark:bg-purple-500/20',
    badgeText: 'text-purple-700 dark:text-purple-300',
    dot: 'bg-purple-500 dark:bg-purple-400',
  },
  sage: {
    id: 'sage',
    label: 'Sage',
    badgeBg: 'bg-emerald-100/80 dark:bg-emerald-500/20',
    badgeText: 'text-emerald-700 dark:text-emerald-300',
    dot: 'bg-emerald-500 dark:bg-emerald-400',
  },
  amber: {
    id: 'amber',
    label: 'Warm Sand',
    badgeBg: 'bg-amber-100/85 dark:bg-amber-500/20',
    badgeText: 'text-amber-700 dark:text-amber-300',
    dot: 'bg-amber-500 dark:bg-amber-400',
  },
}

export const BOARD_ACCENT_LIST = Object.values(BOARD_ACCENTS)
