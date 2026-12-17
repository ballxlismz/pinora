export type NavSection = 'home' | 'boards' | 'archive' | 'trash'

export type ItemType = 'image' | 'video' | 'file' | 'link' | 'note' | 'task'

export type ItemFilter = 'all' | ItemType

export type BoardStatus = 'active' | 'archived' | 'trashed'

export type CollageLayout = 'feature-left' | 'split-two' | 'single-tall' | 'single-wide'

export type SortOption = 'updated' | 'title' | 'progress' | 'items'

export interface BoardAccent {
  id: 'violet' | 'periwinkle' | 'blush' | 'lilac' | 'sage' | 'amber'
  label: string
  badgeBg: string
  badgeText: string
  dot: string
}

export interface PinItem {
  id: string
  boardId: string
  type: ItemType
  title: string
  content?: string
  url?: string
  domain?: string
  thumbnailUrl?: string
  fileName?: string
  fileExt?: string
  mimeType?: string
  duration?: string
  /** Stored size in megabytes for realistic workspace storage calculation */
  sizeMb: number
  /** Applies when type === 'task' */
  completed?: boolean
  tags: string[]
  createdAt: string
  updatedAt: string
}

export interface Board {
  id: string
  title: string
  subtitle: string
  category: string
  accent: BoardAccent['id']
  layout: CollageLayout
  /** Asset keys (e.g. "asset:work-desk") or uploaded data URLs */
  coverImages: string[]
  status: BoardStatus
  pinned?: boolean
  createdAt: string
  updatedAt: string
  trashedAt?: string | null
}

export interface WorkspaceData {
  version: number
  storageQuotaMb: number
  boards: Board[]
  items: PinItem[]
  updatedAt: string
}

export interface CreateBoardInput {
  title: string
  subtitle: string
  category: string
  accent: BoardAccent['id']
  layout: CollageLayout
  coverImages: string[]
}

export interface UpdateBoardInput {
  title?: string
  subtitle?: string
  category?: string
  accent?: BoardAccent['id']
  layout?: CollageLayout
  coverImages?: string[]
  status?: BoardStatus
  pinned?: boolean
}

export interface CreateItemInput {
  boardId: string
  type: ItemType
  title: string
  content?: string
  url?: string
  domain?: string
  thumbnailUrl?: string
  fileName?: string
  fileExt?: string
  mimeType?: string
  duration?: string
  sizeMb?: number
  completed?: boolean
  tags?: string[]
}

export interface UpdateItemInput {
  boardId?: string
  type?: ItemType
  title?: string
  content?: string
  url?: string
  domain?: string
  thumbnailUrl?: string
  fileName?: string
  fileExt?: string
  mimeType?: string
  duration?: string
  sizeMb?: number
  completed?: boolean
  tags?: string[]
}

export interface ToastMessage {
  id: string
  title: string
  description?: string
  tone?: 'default' | 'success' | 'warning'
  actionLabel?: string
  onAction?: () => void
}
