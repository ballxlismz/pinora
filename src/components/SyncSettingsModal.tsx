import { useState } from 'react'
import { Check, Cloud, CloudOff, Copy, Download, RefreshCw, Upload, X } from 'lucide-react'
import {
  SUPABASE_SETUP_SQL,
  loadSupabaseConfig,
  saveSupabaseConfig,
  type SupabaseConfig,
} from '../services/storage/supabaseRepo'

interface SyncSettingsModalProps {
  isOpen: boolean
  onClose: () => void
  onTestAndSave: (config: SupabaseConfig) => Promise<void>
  onPullFromCloud: () => Promise<void>
  onPushToCloud: () => Promise<void>
  onDisconnect: () => void
}

export function SyncSettingsModal({
  isOpen,
  onClose,
  onTestAndSave,
  onPullFromCloud,
  onPushToCloud,
  onDisconnect,
}: SyncSettingsModalProps) {
  const initial = loadSupabaseConfig()
  const [url, setUrl] = useState(initial?.url ?? '')
  const [anonKey, setAnonKey] = useState(initial?.anonKey ?? '')
  const [workspaceId, setWorkspaceId] = useState(initial?.workspaceId ?? 'default')
  const [busy, setBusy] = useState(false)
  const [copiedSql, setCopiedSql] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!isOpen) return null

  const isConnected = Boolean(initial?.url && initial?.anonKey)

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!url.trim() || !anonKey.trim()) {
      setError('กรุณากรอก Supabase URL และ Anon Key')
      return
    }
    setBusy(true)
    setError(null)
    try {
      const cfg: SupabaseConfig = {
        url: url.trim().replace(/\/+$/, ''),
        anonKey: anonKey.trim(),
        workspaceId: workspaceId.trim() || 'default',
      }
      await onTestAndSave(cfg)
      saveSupabaseConfig(cfg)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'เชื่อมต่อ Supabase ไม่สำเร็จ')
    } finally {
      setBusy(false)
    }
  }

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(SUPABASE_SETUP_SQL)
      setCopiedSql(true)
      setTimeout(() => setCopiedSql(false), 1800)
    } catch {
      // Ignore clipboard error
    }
  }

  const handleAction = async (fn: () => Promise<void>) => {
    setBusy(true)
    setError(null)
    try {
      await fn()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ซิงก์ข้อมูลไม่สำเร็จ')
    } finally {
      setBusy(false)
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#120d21]/35 p-4 backdrop-blur-md dark:bg-black/68"
      onClick={onClose}
    >
      <div
        className="glass-panel-strong w-full max-w-lg rounded-3xl p-6 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-10 w-10 items-center justify-center rounded-2xl bg-brand-soft text-brand-ink">
              {isConnected ? <Cloud className="h-5 w-5" /> : <CloudOff className="h-5 w-5" />}
            </span>
            <div>
              <h2 className="text-base font-bold text-ink">Cloud Sync (Supabase)</h2>
              <p className="text-xs text-ink-muted">
                {isConnected ? 'เชื่อมต่อแล้ว · ซิงก์ข้อมูลข้ามมือถือและคอมพิวเตอร์' : 'ยังไม่ได้เชื่อมต่อ · เก็บข้อมูลเฉพาะในเครื่องนี้'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="btn-glass flex h-9 w-9 items-center justify-center rounded-xl text-ink-secondary"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSave} className="space-y-3.5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-ink-secondary">Supabase Project URL</label>
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              placeholder="https://xxxxx.supabase.co"
              className="ring-focus-only w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:ring-4 focus:ring-brand-soft"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-ink-secondary">Supabase Anon Key</label>
            <input
              type="password"
              value={anonKey}
              onChange={(e) => setAnonKey(e.target.value)}
              placeholder="eyJhbGciOi..."
              className="ring-focus-only w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:ring-4 focus:ring-brand-soft"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-ink-secondary">Workspace ID (ใช้ชื่อเดียวกันทุกเครื่อง)</label>
            <input
              type="text"
              value={workspaceId}
              onChange={(e) => setWorkspaceId(e.target.value)}
              placeholder="default"
              className="ring-focus-only w-full rounded-xl border border-line bg-surface px-3.5 py-2.5 text-sm text-ink placeholder:text-ink-muted focus:border-brand focus:ring-4 focus:ring-brand-soft"
            />
          </div>

          {error && (
            <p className="rounded-xl bg-rose-500/10 px-3 py-2 text-xs font-medium text-rose-500">{error}</p>
          )}

          <div className="flex flex-wrap items-center gap-2 pt-1">
            <button
              type="submit"
              disabled={busy}
              className="btn-brand inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold text-white disabled:opacity-60"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${busy ? 'animate-spin' : ''}`} />
              บันทึกและเชื่อมต่อ
            </button>

            {isConnected && (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleAction(onPullFromCloud)}
                  className="btn-glass inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-ink"
                >
                  <Download className="h-3.5 w-3.5" />
                  ดึงจาก Cloud
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => handleAction(onPushToCloud)}
                  className="btn-glass inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold text-ink"
                >
                  <Upload className="h-3.5 w-3.5" />
                  อัปโหลดขึ้น Cloud
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    saveSupabaseConfig(null)
                    setUrl('')
                    setAnonKey('')
                    onDisconnect()
                  }}
                  className="ml-auto rounded-xl px-3 py-2 text-xs font-medium text-rose-500 hover:bg-rose-500/10"
                >
                  ยกเลิกการเชื่อมต่อ
                </button>
              </>
            )}
          </div>
        </form>

        <div className="mt-5 rounded-2xl border border-line bg-brand-mist/60 p-3.5">
          <div className="mb-2 flex items-center justify-between gap-2">
            <span className="text-xs font-semibold text-ink">SQL สำหรับสร้างตารางใน Supabase (รันครั้งเดียว)</span>
            <button
              type="button"
              onClick={handleCopySql}
              className="btn-glass inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-semibold text-brand-ink"
            >
              {copiedSql ? <Check className="h-3 w-3" /> : <Copy className="h-3 w-3" />}
              {copiedSql ? 'คัดลอกแล้ว' : 'คัดลอก SQL'}
            </button>
          </div>
          <pre className="max-h-28 overflow-auto rounded-xl bg-surface/80 p-2.5 text-[11px] leading-relaxed text-ink-secondary">
            {SUPABASE_SETUP_SQL}
          </pre>
        </div>
      </div>
    </div>
  )
}
