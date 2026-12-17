import type { WorkspaceData } from '../../types/pinora'

/**
 * Storage contract for Pinora.
 *
 * All UI state reads and writes flow through this async interface so you can swap
 * LocalStorage for Supabase (PostgreSQL + Storage) or Firebase (Firestore + Storage)
 * later without changing any React components.
 *
 * Example migration steps (Supabase):
 * 1. Create `supabaseRepo.ts` implementing `PinoraRepository`.
 * 2. Map `boards` and `items` to Supabase tables keyed by `user_id`.
 * 3. Upload raw image/file blobs to a Supabase Storage bucket and store public/signed URLs.
 * 4. Export `supabaseRepository` from `src/services/storage/index.ts`.
 */
export interface PinoraRepository {
  readonly providerName: string
  loadWorkspace(): Promise<WorkspaceData>
  saveWorkspace(workspace: WorkspaceData): Promise<void>
  resetWorkspace(): Promise<WorkspaceData>
}
