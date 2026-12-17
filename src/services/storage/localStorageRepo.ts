import { createSeedWorkspace, WORKSPACE_SCHEMA_VERSION } from '../../data/seedData'
import type { WorkspaceData } from '../../types/pinora'
import type { PinoraRepository } from './repository'

const STORAGE_KEY = 'pinora.workspace.v1'

function isValidWorkspace(candidate: unknown): candidate is WorkspaceData {
  if (!candidate || typeof candidate !== 'object') return false
  const data = candidate as Partial<WorkspaceData>
  return (
    typeof data.version === 'number' &&
    data.version === WORKSPACE_SCHEMA_VERSION &&
    Array.isArray(data.boards) &&
    Array.isArray(data.items) &&
    typeof data.storageQuotaMb === 'number'
  )
}

export class LocalStorageRepository implements PinoraRepository {
  readonly providerName = 'LocalStorage'

  async loadWorkspace(): Promise<WorkspaceData> {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY)
      if (!raw) {
        const seeded = createSeedWorkspace()
        await this.saveWorkspace(seeded)
        return seeded
      }

      const parsed: unknown = JSON.parse(raw)
      if (!isValidWorkspace(parsed)) {
        const seeded = createSeedWorkspace()
        await this.saveWorkspace(seeded)
        return seeded
      }

      return parsed
    } catch {
      return createSeedWorkspace()
    }
  }

  async saveWorkspace(workspace: WorkspaceData): Promise<void> {
    const payload: WorkspaceData = {
      ...workspace,
      updatedAt: new Date().toISOString(),
    }

    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(payload))
    } catch (error) {
      // Surface quota issues cleanly without crashing the UI
      console.warn('[Pinora] Failed to persist workspace to localStorage:', error)
      throw new Error('พื้นที่ LocalStorage เต็ม กรุณาลบรูปขนาดใหญ่หรือบางบอร์ดที่ไม่ใช้')
    }
  }

  async resetWorkspace(): Promise<WorkspaceData> {
    const seeded = createSeedWorkspace()
    await this.saveWorkspace(seeded)
    return seeded
  }
}
