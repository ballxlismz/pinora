import type { Board, ItemFilter, PinItem } from '../types/pinora'

export interface BoardStats {
  totalItems: number
  tasks: PinItem[]
  completedTasks: number
  progressPercent: number
  counts: Record<Exclude<ItemFilter, 'all'>, number>
}

export interface WorkspaceStats {
  activeBoards: number
  archivedBoards: number
  trashedBoards: number
  totalItems: number
  totalTasks: number
  completedTasks: number
  taskPercent: number
  storageUsedMb: number
  storagePercent: number
  filterCounts: Record<ItemFilter, number>
}

export function getBoardStats(boardId: string, items: PinItem[]): BoardStats {
  const boardItems = items.filter((item) => item.boardId === boardId)
  const counts: Record<Exclude<ItemFilter, 'all'>, number> = {
    image: 0,
    video: 0,
    file: 0,
    link: 0,
    note: 0,
    task: 0,
  }
  const tasks: PinItem[] = []

  for (const item of boardItems) {
    counts[item.type] += 1
    if (item.type === 'task') {
      tasks.push(item)
    }
  }

  const completedTasks = tasks.filter((task) => task.completed).length
  const progressPercent = tasks.length > 0 ? Math.round((completedTasks / tasks.length) * 100) : 0

  return {
    totalItems: boardItems.length,
    tasks,
    completedTasks,
    progressPercent,
    counts,
  }
}

export function getWorkspaceStats(
  boards: Board[],
  items: PinItem[],
  storageQuotaMb: number,
): WorkspaceStats {
  const activeBoardIds = new Set<string>()
  let activeBoards = 0
  let archivedBoards = 0
  let trashedBoards = 0

  for (const board of boards) {
    if (board.status === 'active') {
      activeBoards += 1
      activeBoardIds.add(board.id)
    } else if (board.status === 'archived') {
      archivedBoards += 1
    } else {
      trashedBoards += 1
    }
  }

  const filterCounts: Record<ItemFilter, number> = {
    all: 0,
    image: 0,
    video: 0,
    file: 0,
    link: 0,
    note: 0,
    task: 0,
  }

  let totalTasks = 0
  let completedTasks = 0
  let storageUsedMb = 0

  for (const item of items) {
    // Storage includes all non-trashed + trashed items still occupying space
    storageUsedMb += item.sizeMb

    if (!activeBoardIds.has(item.boardId)) continue
    filterCounts.all += 1
    filterCounts[item.type] += 1

    if (item.type === 'task') {
      totalTasks += 1
      if (item.completed) completedTasks += 1
    }
  }

  const taskPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0
  const storagePercent =
    storageQuotaMb > 0 ? Math.min(100, Math.round((storageUsedMb / storageQuotaMb) * 100)) : 0

  return {
    activeBoards,
    archivedBoards,
    trashedBoards,
    totalItems: filterCounts.all,
    totalTasks,
    completedTasks,
    taskPercent,
    storageUsedMb,
    storagePercent,
    filterCounts,
  }
}

export function getGreetingByHour(hour = new Date().getHours()): string {
  if (hour >= 5 && hour < 12) return 'สวัสดีตอนเช้า'
  if (hour >= 12 && hour < 17) return 'สวัสดีตอนบ่าย'
  if (hour >= 17 && hour < 21) return 'สวัสดีตอนเย็น'
  return 'สวัสดีตอนดึก'
}

export function getBoardPreviewImages(board: Board, items: PinItem[]): string[] {
  const fromBoard = board.coverImages.filter(Boolean)
  if (fromBoard.length >= 3) return fromBoard
  const itemThumbs = items
    .filter((item) => item.boardId === board.id && item.thumbnailUrl)
    .map((item) => item.thumbnailUrl as string)
  const merged = [...fromBoard]
  for (const thumb of itemThumbs) {
    if (!merged.includes(thumb)) merged.push(thumb)
    if (merged.length >= 3) break
  }
  return merged
}
