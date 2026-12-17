import type { ItemType } from '../types/pinora'

export interface DetectedPayload {
  type: ItemType
  title: string
  content?: string
  url?: string
  domain?: string
  thumbnailUrl?: string
  fileName?: string
  fileExt?: string
  mimeType?: string
  sizeMb: number
  completed?: boolean
}

const URL_REGEX = /^https?:\/\/\S+$/i
const VIDEO_HOSTS = ['youtube.com', 'youtu.be', 'vimeo.com', 'tiktok.com', 'loom.com']
const IMAGE_EXTENSIONS = ['.png', '.jpg', '.jpeg', '.webp', '.gif', '.avif', '.svg']

export function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`
}

export function extractDomain(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl)
    return parsed.hostname.replace(/^www\./, '')
  } catch {
    return rawUrl
  }
}

const GENERIC_SLUGS = new Set([
  'docs',
  'doc',
  'reference',
  'index',
  'home',
  'about',
  'guide',
  'page',
  'blog',
])

export function suggestTitleFromUrl(rawUrl: string): string {
  try {
    const parsed = new URL(rawUrl)
    const domain = parsed.hostname.replace(/^www\./, '')
    const segments = parsed.pathname.split('/').filter(Boolean)
    const last = segments[segments.length - 1]
    if (!last || last.length < 3) return domain
    const cleaned = decodeURIComponent(last)
      .replace(/\.[a-z0-9]{2,5}$/i, '')
      .replace(/[-_]+/g, ' ')
      .trim()
    if (!cleaned || cleaned.length > 64) return domain
    const titled = cleaned.charAt(0).toUpperCase() + cleaned.slice(1)
    if (GENERIC_SLUGS.has(cleaned.toLowerCase())) {
      const site = domain.split('.')[0]
      const siteLabel = site ? site.charAt(0).toUpperCase() + site.slice(1) : domain
      return `${siteLabel} — ${titled}`
    }
    return titled
  } catch {
    return rawUrl.slice(0, 48)
  }
}

export function detectTextPayload(rawInput: string): DetectedPayload {
  const trimmed = rawInput.trim()

  // Checkbox / task shorthand: "- [ ] Buy milk" or "[] Review PR"
  const taskMatch = trimmed.match(/^(?:-\s*)?\[\s*([xX]?)\s*\]\s+(.+)$/s)
  if (taskMatch) {
    return {
      type: 'task',
      title: taskMatch[2].trim().slice(0, 120),
      completed: taskMatch[1].toLowerCase() === 'x',
      sizeMb: 0.05,
    }
  }

  // URL detection (single line or starts with URL)
  const firstLine = trimmed.split('\n')[0].trim()
  const restLines = trimmed.split('\n').slice(1).join('\n').trim()
  const normalizedUrl =
    URL_REGEX.test(firstLine)
      ? firstLine
      : /^www\.\S+\.\S+$/i.test(firstLine)
        ? `https://${firstLine}`
        : null

  if (normalizedUrl) {
    const domain = extractDomain(normalizedUrl)
    const lowerUrl = normalizedUrl.toLowerCase().split('?')[0]

    if (VIDEO_HOSTS.some((host) => domain === host || domain.endsWith(`.${host}`))) {
      return {
        type: 'video',
        title: `วิดีโอจาก ${domain}`,
        url: normalizedUrl,
        domain,
        content: restLines || undefined,
        sizeMb: 1.2,
      }
    }

    if (IMAGE_EXTENSIONS.some((ext) => lowerUrl.endsWith(ext))) {
      return {
        type: 'image',
        title: suggestTitleFromUrl(normalizedUrl),
        url: normalizedUrl,
        domain,
        thumbnailUrl: normalizedUrl,
        content: restLines || undefined,
        sizeMb: 0.8,
      }
    }

    return {
      type: 'link',
      title: suggestTitleFromUrl(normalizedUrl),
      url: normalizedUrl,
      domain,
      content: restLines || undefined,
      sizeMb: 0.2,
    }
  }

  // Default: Note (first line becomes title, remaining lines become content)
  const lines = trimmed
    .split('\n')
    .map((line) => line.trim())
    .filter(Boolean)
  const title = (lines[0] ?? 'โน้ตใหม่').slice(0, 80)
  const content = lines.length > 1 ? lines.slice(1).join('\n') : trimmed.length > 80 ? trimmed : undefined

  return {
    type: 'note',
    title,
    content,
    sizeMb: Math.max(0.05, Number((new Blob([trimmed]).size / (1024 * 1024)).toFixed(3))),
  }
}

/**
 * Compresses dropped/uploaded images into a crisp JPEG/WebP data URL
 * so multiple uploads persist smoothly inside browser localStorage.
 */
export function compressImageFile(file: File, maxDimension = 1200, quality = 0.82): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onerror = () => reject(new Error('ไม่สามารถอ่านไฟล์รูปภาพได้'))
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : ''
      if (!dataUrl) {
        reject(new Error('ไฟล์รูปภาพไม่ถูกต้อง'))
        return
      }

      const img = new Image()
      img.onerror = () => resolve(dataUrl)
      img.onload = () => {
        const scale = Math.min(1, maxDimension / Math.max(img.width, img.height))
        const targetWidth = Math.max(1, Math.round(img.width * scale))
        const targetHeight = Math.max(1, Math.round(img.height * scale))

        const canvas = document.createElement('canvas')
        canvas.width = targetWidth
        canvas.height = targetHeight
        const ctx = canvas.getContext('2d')
        if (!ctx) {
          resolve(dataUrl)
          return
        }

        ctx.drawImage(img, 0, 0, targetWidth, targetHeight)
        try {
          const outputType = file.type === 'image/png' ? 'image/webp' : 'image/jpeg'
          const compressed = canvas.toDataURL(outputType, quality)
          resolve(compressed.length < dataUrl.length ? compressed : dataUrl)
        } catch {
          resolve(dataUrl)
        }
      }
      img.src = dataUrl
    }
    reader.readAsDataURL(file)
  })
}

export async function detectFilePayload(file: File): Promise<DetectedPayload> {
  const sizeMb = Math.max(0.05, Number((file.size / (1024 * 1024)).toFixed(2)))
  const extMatch = file.name.match(/\.([a-z0-9]+)$/i)
  const fileExt = extMatch ? extMatch[1].toUpperCase() : 'FILE'

  if (file.type.startsWith('image/')) {
    const thumbnailUrl = await compressImageFile(file)
    return {
      type: 'image',
      title: file.name.replace(/\.[^.]+$/, '') || 'รูปภาพที่อัปโหลด',
      thumbnailUrl,
      fileName: file.name,
      fileExt,
      mimeType: file.type,
      sizeMb,
    }
  }

  if (file.type.startsWith('video/')) {
    return {
      type: 'video',
      title: file.name.replace(/\.[^.]+$/, '') || 'วิดีโอที่อัปโหลด',
      content: `ไฟล์วิดีโอ ${fileExt} (${formatStorageSize(sizeMb)})`,
      fileName: file.name,
      fileExt,
      mimeType: file.type,
      sizeMb,
    }
  }

  return {
    type: 'file',
    title: file.name,
    content: file.type ? `ชนิดไฟล์: ${file.type}` : `เอกสาร ${fileExt}`,
    fileName: file.name,
    fileExt,
    mimeType: file.type || 'application/octet-stream',
    sizeMb,
  }
}

export function formatStorageSize(mb: number): string {
  if (mb >= 1024) {
    const gb = mb / 1024
    return `${Number.isInteger(gb) ? gb : gb.toFixed(2)} GB`
  }
  if (mb >= 10) {
    return `${mb.toFixed(0)} MB`
  }
  if (mb >= 1) {
    return `${mb.toFixed(1)} MB`
  }
  return `${Math.max(1, Math.round(mb * 1024))} KB`
}

export function formatRelativeTime(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime()
  const minutes = Math.max(0, Math.floor(diffMs / 60000))
  if (minutes < 1) return 'เมื่อสักครู่'
  if (minutes < 60) return `${minutes} นาทีที่แล้ว`
  const hours = Math.floor(minutes / 60)
  if (hours < 24) return `${hours} ชม. ที่แล้ว`
  const days = Math.floor(hours / 24)
  if (days < 30) return `${days} วันที่แล้ว`
  const months = Math.floor(days / 30)
  return `${months} เดือนที่แล้ว`
}

export function getSafeExternalUrl(url?: string): string | undefined {
  if (!url) return undefined
  try {
    const parsed = new URL(url)
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString()
    }
    return undefined
  } catch {
    return undefined
  }
}

export const ITEM_TYPE_META: Record<
  ItemType,
  { label: string; labelTh: string; chipBg: string; chipText: string }
> = {
  image: {
    label: 'Images',
    labelTh: 'รูปภาพ',
    chipBg: 'bg-pink-100/80 dark:bg-pink-500/20',
    chipText: 'text-pink-700 dark:text-pink-300',
  },
  video: {
    label: 'Videos',
    labelTh: 'วิดีโอ',
    chipBg: 'bg-purple-100/85 dark:bg-purple-500/20',
    chipText: 'text-purple-700 dark:text-purple-300',
  },
  file: {
    label: 'Files',
    labelTh: 'ไฟล์',
    chipBg: 'bg-indigo-100/80 dark:bg-indigo-500/20',
    chipText: 'text-indigo-700 dark:text-indigo-300',
  },
  link: {
    label: 'Links',
    labelTh: 'ลิงก์',
    chipBg: 'bg-violet-100/85 dark:bg-violet-500/20',
    chipText: 'text-violet-700 dark:text-violet-300',
  },
  note: {
    label: 'Notes',
    labelTh: 'โน้ต',
    chipBg: 'bg-amber-100/80 dark:bg-amber-500/20',
    chipText: 'text-amber-700 dark:text-amber-300',
  },
  task: {
    label: 'Tasks',
    labelTh: 'งาน',
    chipBg: 'bg-emerald-100/80 dark:bg-emerald-500/20',
    chipText: 'text-emerald-700 dark:text-emerald-300',
  },
}

const CATEGORY_HINTS: Array<{ keywords: string[]; targets: string[] }> = [
  {
    keywords: [
      'figma',
      'notion',
      'jira',
      'slack',
      'linear',
      'meeting',
      'ประชุม',
      'ลูกค้า',
      'งาน',
      'สไลด์',
      'demo',
      'report',
      'deck',
      'spec',
      'brand',
      'รีแบรนด์',
      'โปรเจกต์',
      'invoice',
      'project',
    ],
    targets: ['work', 'design'],
  },
  {
    keywords: [
      'react',
      'typescript',
      'tailwind',
      'github',
      'mdn',
      'supabase',
      'firebase',
      'python',
      'course',
      'คอร์ส',
      'เรียน',
      'สรุป',
      'tutorial',
      'docs',
      'ai',
      'ux',
      'code',
      'coding',
      'หนังสือเรียน',
      'paper',
    ],
    targets: ['learning', 'study'],
  },
  {
    keywords: [
      'kyoto',
      'tokyo',
      'japan',
      'ญี่ปุ่น',
      'เกียวโต',
      'โตเกียว',
      'เที่ยว',
      'ทริป',
      'โรงแรม',
      'ที่พัก',
      'hotel',
      'flight',
      'ตั๋ว',
      'maps.google',
      'airbnb',
      'agoda',
      'เชียงใหม่',
      'คาเฟ่',
      'ซากุระ',
      'esim',
    ],
    targets: ['travel', 'trip'],
  },
  {
    keywords: [
      'awwwards',
      'dribbble',
      'behance',
      'pinterest',
      'cosmos',
      'glass',
      'เรฟ',
      'moodboard',
      'มู้ดบอร์ด',
      'ไอเดีย',
      'แรงบันดาลใจ',
      'สี',
      'palette',
      'พาสเทล',
      'font',
      'ฟอนต์',
      'aesthetic',
      'ดอกไม้',
    ],
    targets: ['inspiration', 'ideas', 'design'],
  },
  {
    keywords: [
      'desk',
      'โต๊ะ',
      'เก้าอี้',
      'keyboard',
      'คีย์บอร์ด',
      'keycap',
      'โคมไฟ',
      'lamp',
      'monitor',
      'แต่งห้อง',
      'บ้าน',
      'ikea',
      'shopee',
      'lazada',
      'ชั้นวาง',
      'แจกัน',
      'setup',
    ],
    targets: ['lifestyle', 'home', 'desk'],
  },
  {
    keywords: [
      'youtube',
      'youtu.be',
      'netflix',
      'spotify',
      'podcast',
      'พอดแคสต์',
      'recipe',
      'สูตร',
      'อาหาร',
      'มัทฉะ',
      'matcha',
      'กาแฟ',
      'ลาเต้',
      'latte',
      'หนัง',
      'ซีรีส์',
      'เพลง',
      'อ่าน',
      'watch',
    ],
    targets: ['personal', 'watchlist', 'recipe'],
  },
]

/**
 * Picks the most likely active board for a pasted URL, text note, or filename
 * by matching direct board metadata plus common Thai/English topic keywords.
 */
export function suggestBoardForText<
  T extends { id: string; title: string; category: string; subtitle: string },
>(rawText: string, boards: T[]): { board: T; matched: boolean } | null {
  if (boards.length === 0) return null
  const query = rawText.trim().toLowerCase()
  if (!query) return { board: boards[0], matched: false }

  let bestBoard: T | null = null
  let bestScore = 0

  for (const board of boards) {
    const haystack = `${board.title} ${board.category} ${board.subtitle}`.toLowerCase()
    let score = 0

    // Direct match against board title / category words (supports custom user boards)
    const tokens = `${board.title} ${board.category}`
      .toLowerCase()
      .split(/[\s,&/]+/)
      .filter((token) => token.length >= 2)
    for (const token of tokens) {
      if (query.includes(token)) score += 6
    }

    // Topic keyword heuristic
    for (const hint of CATEGORY_HINTS) {
      const boardMatchesHint = hint.targets.some((target) => haystack.includes(target))
      if (!boardMatchesHint) continue
      for (const keyword of hint.keywords) {
        if (query.includes(keyword)) score += 3
      }
    }

    if (score > bestScore) {
      bestScore = score
      bestBoard = board
    }
  }

  if (bestBoard && bestScore > 0) {
    return { board: bestBoard, matched: true }
  }
  return { board: boards[0], matched: false }
}

