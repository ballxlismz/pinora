import { useCallback, useEffect, useState } from 'react'
import { createSeedWorkspace, WORKSPACE_SCHEMA_VERSION } from '../data/seedData'
import { pinoraRepository } from '../services/storage'
import type {
  Board,
  CreateBoardInput,
  CreateItemInput,
  PinItem,
  ToastMessage,
  UpdateBoardInput,
  UpdateItemInput,
  WorkspaceData,
} from '../types/pinora'
import { createId } from '../utils/contentDetector'

interface AddItemOptions {
  boardName?: string
  onOpen?: () => void
  silent?: boolean
}

export function usePinoraStore() {
  const [workspace, setWorkspace] = useState<WorkspaceData>(() => createSeedWorkspace())
  const [isLoaded, setIsLoaded] = useState(false)
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id))
  }, [])

  const pushToast = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = createId('toast')
      setToasts((prev) => [...prev.slice(-2), { ...toast, id }])
      window.setTimeout(() => {
        dismissToast(id)
      }, toast.onAction ? 4800 : 3000)
    },
    [dismissToast],
  )

  useEffect(() => {
    let active = true
    pinoraRepository.loadWorkspace().then((data) => {
      if (!active) return
      setWorkspace(data)
      setIsLoaded(true)
    })
    return () => {
      active = false
    }
  }, [])

  const commitWorkspace = useCallback(
    (updater: (prev: WorkspaceData) => WorkspaceData) => {
      setWorkspace((prev) => {
        const next = updater(prev)
        pinoraRepository.saveWorkspace(next).catch((err: unknown) => {
          const message = err instanceof Error ? err.message : 'บันทึกข้อมูลไม่สำเร็จ'
          pushToast({ title: 'ไม่สามารถบันทึกได้', description: message, tone: 'warning' })
        })
        return next
      })
    },
    [pushToast],
  )

  const createBoard = useCallback(
    (input: CreateBoardInput): Board => {
      const now = new Date().toISOString()
      const board: Board = {
        id: createId('board'),
        title: input.title.trim() || 'Untitled Board',
        subtitle: input.subtitle.trim(),
        category: input.category.trim() || 'General',
        accent: input.accent,
        layout: input.layout,
        coverImages: input.coverImages.length > 0 ? input.coverImages : ['asset:ideas-glass'],
        status: 'active',
        pinned: false,
        createdAt: now,
        updatedAt: now,
      }
      commitWorkspace((prev) => ({
        ...prev,
        boards: [board, ...prev.boards],
      }))
      pushToast({ title: `สร้างบอร์ด "${board.title}" แล้ว`, tone: 'success' })
      return board
    },
    [commitWorkspace, pushToast],
  )

  const updateBoard = useCallback(
    (boardId: string, patch: UpdateBoardInput, silent = false) => {
      const now = new Date().toISOString()
      commitWorkspace((prev) => ({
        ...prev,
        boards: prev.boards.map((board) =>
          board.id === boardId
            ? {
                ...board,
                ...patch,
                trashedAt:
                  patch.status === 'trashed'
                    ? now
                    : patch.status !== undefined
                      ? null
                      : board.trashedAt,
                updatedAt: now,
              }
            : board,
        ),
      }))
      if (!silent) {
        pushToast({ title: 'อัปเดตบอร์ดเรียบร้อยแล้ว', tone: 'success' })
      }
    },
    [commitWorkspace, pushToast],
  )

  const togglePinBoard = useCallback(
    (board: Board) => {
      const nextPinned = !board.pinned
      commitWorkspace((prev) => ({
        ...prev,
        boards: prev.boards.map((entry) =>
          entry.id === board.id ? { ...entry, pinned: nextPinned } : entry,
        ),
      }))
      pushToast({
        title: nextPinned ? `ปักหมุด "${board.title}" แล้ว` : `เลิกปักหมุด "${board.title}" แล้ว`,
        tone: 'default',
      })
    },
    [commitWorkspace, pushToast],
  )

  const archiveBoard = useCallback(
    (board: Board) => {
      const prevStatus = board.status
      updateBoard(board.id, { status: 'archived', pinned: false }, true)
      pushToast({
        title: `เก็บ "${board.title}" ไว้ใน Archive แล้ว`,
        actionLabel: 'เลิกทำ',
        onAction: () => updateBoard(board.id, { status: prevStatus, pinned: board.pinned }, true),
      })
    },
    [pushToast, updateBoard],
  )

  const trashBoard = useCallback(
    (board: Board) => {
      const prevStatus = board.status
      updateBoard(board.id, { status: 'trashed', pinned: false }, true)
      pushToast({
        title: `ย้าย "${board.title}" ไปที่ Trash แล้ว`,
        actionLabel: 'กู้คืน',
        onAction: () => updateBoard(board.id, { status: prevStatus, pinned: board.pinned }, true),
      })
    },
    [pushToast, updateBoard],
  )

  const restoreBoard = useCallback(
    (board: Board) => {
      updateBoard(board.id, { status: 'active' }, true)
      pushToast({ title: `กู้คืนบอร์ด "${board.title}" แล้ว`, tone: 'success' })
    },
    [pushToast, updateBoard],
  )

  const deleteBoardPermanently = useCallback(
    (board: Board) => {
      commitWorkspace((prev) => ({
        ...prev,
        boards: prev.boards.filter((entry) => entry.id !== board.id),
        items: prev.items.filter((item) => item.boardId !== board.id),
      }))
      pushToast({ title: `ลบ "${board.title}" ถาวรแล้ว` })
    },
    [commitWorkspace, pushToast],
  )

  const emptyTrash = useCallback(() => {
    commitWorkspace((prev) => {
      const trashedIds = new Set(prev.boards.filter((b) => b.status === 'trashed').map((b) => b.id))
      return {
        ...prev,
        boards: prev.boards.filter((b) => b.status !== 'trashed'),
        items: prev.items.filter((item) => !trashedIds.has(item.boardId)),
      }
    })
    pushToast({ title: 'ล้าง Trash เรียบร้อยแล้ว' })
  }, [commitWorkspace, pushToast])

  const addItem = useCallback(
    (input: CreateItemInput, options?: AddItemOptions): PinItem => {
      const now = new Date().toISOString()
      const item: PinItem = {
        id: createId('item'),
        boardId: input.boardId,
        type: input.type,
        title: input.title.trim() || 'รายการใหม่',
        content: input.content?.trim() || undefined,
        url: input.url?.trim() || undefined,
        domain: input.domain?.trim() || undefined,
        thumbnailUrl: input.thumbnailUrl || undefined,
        fileName: input.fileName || undefined,
        fileExt: input.fileExt || undefined,
        mimeType: input.mimeType || undefined,
        duration: input.duration || undefined,
        sizeMb: input.sizeMb ?? 0.1,
        completed: input.type === 'task' ? Boolean(input.completed) : undefined,
        tags: input.tags?.filter(Boolean) ?? [],
        createdAt: now,
        updatedAt: now,
      }

      commitWorkspace((prev) => ({
        ...prev,
        items: [item, ...prev.items],
        boards: prev.boards.map((board) =>
          board.id === item.boardId ? { ...board, updatedAt: now } : board,
        ),
      }))

      if (!options?.silent) {
        pushToast({
          title: `บันทึก "${item.title}" แล้ว`,
          description: options?.boardName ? `ลงในบอร์ด ${options.boardName}` : undefined,
          tone: 'success',
          actionLabel: options?.onOpen ? 'เปิดดู' : undefined,
          onAction: options?.onOpen,
        })
      }
      return item
    },
    [commitWorkspace, pushToast],
  )

  const updateItem = useCallback(
    (itemId: string, patch: UpdateItemInput, silent = false) => {
      const now = new Date().toISOString()
      commitWorkspace((prev) => ({
        ...prev,
        items: prev.items.map((item) =>
          item.id === itemId
            ? {
                ...item,
                ...patch,
                title: patch.title !== undefined ? patch.title.trim() || item.title : item.title,
                content: patch.content !== undefined ? patch.content.trim() || undefined : item.content,
                url: patch.url !== undefined ? patch.url.trim() || undefined : item.url,
                updatedAt: now,
              }
            : item,
        ),
      }))
      if (!silent) {
        pushToast({ title: 'อัปเดตรายการเรียบร้อยแล้ว', tone: 'success' })
      }
    },
    [commitWorkspace, pushToast],
  )

  const moveItem = useCallback(
    (item: PinItem, targetBoard: Board) => {
      if (item.boardId === targetBoard.id) return
      const previousBoardId = item.boardId
      const now = new Date().toISOString()
      commitWorkspace((prev) => ({
        ...prev,
        items: prev.items.map((entry) =>
          entry.id === item.id ? { ...entry, boardId: targetBoard.id, updatedAt: now } : entry,
        ),
        boards: prev.boards.map((board) =>
          board.id === targetBoard.id ? { ...board, updatedAt: now } : board,
        ),
      }))
      pushToast({
        title: `ย้ายไปที่ "${targetBoard.title}" แล้ว`,
        description: item.title,
        actionLabel: 'เลิกทำ',
        onAction: () => updateItem(item.id, { boardId: previousBoardId }, true),
      })
    },
    [commitWorkspace, pushToast, updateItem],
  )

  const toggleTask = useCallback(
    (itemId: string) => {
      const now = new Date().toISOString()
      commitWorkspace((prev) => {
        const target = prev.items.find((item) => item.id === itemId)
        if (!target || target.type !== 'task') return prev
        return {
          ...prev,
          items: prev.items.map((item) =>
            item.id === itemId ? { ...item, completed: !item.completed, updatedAt: now } : item,
          ),
          boards: prev.boards.map((board) =>
            board.id === target.boardId ? { ...board, updatedAt: now } : board,
          ),
        }
      })
    },
    [commitWorkspace],
  )

  const deleteItem = useCallback(
    (item: PinItem) => {
      commitWorkspace((prev) => ({
        ...prev,
        items: prev.items.filter((entry) => entry.id !== item.id),
      }))
      pushToast({
        title: `ลบ "${item.title}" แล้ว`,
        actionLabel: 'เลิกทำ',
        onAction: () => {
          commitWorkspace((prev) => ({
            ...prev,
            items: [item, ...prev.items],
          }))
        },
      })
    },
    [commitWorkspace, pushToast],
  )

  const exportWorkspaceJson = useCallback(() => {
    const json = JSON.stringify(workspace, null, 2)
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const dateStamp = new Date().toISOString().slice(0, 10)
    const anchor = document.createElement('a')
    anchor.href = url
    anchor.download = `pinora-backup-${dateStamp}.json`
    anchor.click()
    URL.revokeObjectURL(url)
    pushToast({
      title: 'ส่งออกไฟล์สำรองข้อมูลแล้ว',
      description: `pinora-backup-${dateStamp}.json`,
      tone: 'success',
    })
  }, [pushToast, workspace])

  const importWorkspaceJson = useCallback(
    async (file: File) => {
      try {
        const text = await file.text()
        const parsed: unknown = JSON.parse(text)
        if (
          !parsed ||
          typeof parsed !== 'object' ||
          !Array.isArray((parsed as Partial<WorkspaceData>).boards) ||
          !Array.isArray((parsed as Partial<WorkspaceData>).items)
        ) {
          throw new Error('โครงสร้างไฟล์ไม่ถูกต้อง')
        }
        const incoming = parsed as WorkspaceData
        const normalized: WorkspaceData = {
          version: WORKSPACE_SCHEMA_VERSION,
          storageQuotaMb:
            typeof incoming.storageQuotaMb === 'number' && incoming.storageQuotaMb > 0
              ? incoming.storageQuotaMb
              : workspace.storageQuotaMb,
          boards: incoming.boards,
          items: incoming.items,
          updatedAt: new Date().toISOString(),
        }
        await pinoraRepository.saveWorkspace(normalized)
        setWorkspace(normalized)
        pushToast({
          title: 'นำเข้าข้อมูลสำรองเรียบร้อยแล้ว',
          description: `${normalized.boards.length} บอร์ด • ${normalized.items.length} รายการ`,
          tone: 'success',
        })
      } catch (err) {
        pushToast({
          title: 'ไม่สามารถนำเข้าไฟล์ได้',
          description: err instanceof Error ? err.message : 'กรุณาเลือกไฟล์ Backup JSON ของ Pinora',
          tone: 'warning',
        })
      }
    },
    [pushToast, workspace.storageQuotaMb],
  )

  const resetDemoData = useCallback(async () => {
    const seeded = await pinoraRepository.resetWorkspace()
    setWorkspace(seeded)
    pushToast({ title: 'รีเซ็ตข้อมูลตัวอย่างเรียบร้อยแล้ว', tone: 'success' })
  }, [pushToast])

  return {
    workspace,
    isLoaded,
    providerName: pinoraRepository.providerName,
    toasts,
    dismissToast,
    pushToast,
    createBoard,
    updateBoard,
    togglePinBoard,
    archiveBoard,
    trashBoard,
    restoreBoard,
    deleteBoardPermanently,
    emptyTrash,
    addItem,
    updateItem,
    moveItem,
    toggleTask,
    deleteItem,
    exportWorkspaceJson,
    importWorkspaceJson,
    resetDemoData,
  }
}
