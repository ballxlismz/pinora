import { LocalStorageRepository } from './localStorageRepo'
import type { PinoraRepository } from './repository'

/**
 * Swap this single instance to migrate Pinora to Supabase or Firebase.
 */
export const pinoraRepository: PinoraRepository = new LocalStorageRepository()
