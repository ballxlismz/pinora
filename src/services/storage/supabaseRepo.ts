import type { WorkspaceData } from '../../types/pinora'

export interface SupabaseConfig {
  url: string
  anonKey: string
  workspaceId: string
}

const CONFIG_STORAGE_KEY = 'pinora.supabase.config'

export const SUPABASE_SETUP_SQL = `create table if not exists public.pinora_workspaces (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.pinora_workspaces enable row level security;

create policy "Allow anon read/write pinora_workspaces"
  on public.pinora_workspaces
  for all
  to anon
  using (true)
  with check (true);`

export function loadSupabaseConfig(): SupabaseConfig | null {
  try {
    const raw = window.localStorage.getItem(CONFIG_STORAGE_KEY)
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<SupabaseConfig>
      if (parsed.url && parsed.anonKey) {
        return {
          url: parsed.url.replace(/\/+$/, ''),
          anonKey: parsed.anonKey.trim(),
          workspaceId: parsed.workspaceId?.trim() || 'default',
        }
      }
    }
  } catch {
    // Ignore storage errors
  }

  const envUrl = import.meta.env.VITE_SUPABASE_URL as string | undefined
  const envKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined
  if (envUrl && envKey) {
    return {
      url: envUrl.replace(/\/+$/, ''),
      anonKey: envKey.trim(),
      workspaceId: 'default',
    }
  }

  return null
}

export function saveSupabaseConfig(config: SupabaseConfig | null): void {
  try {
    if (!config) {
      window.localStorage.removeItem(CONFIG_STORAGE_KEY)
      return
    }
    window.localStorage.setItem(
      CONFIG_STORAGE_KEY,
      JSON.stringify({
        url: config.url.replace(/\/+$/, ''),
        anonKey: config.anonKey.trim(),
        workspaceId: config.workspaceId.trim() || 'default',
      }),
    )
  } catch {
    // Ignore storage errors
  }
}

function buildHeaders(config: SupabaseConfig): HeadersInit {
  return {
    'Content-Type': 'application/json',
    apikey: config.anonKey,
    Authorization: `Bearer ${config.anonKey}`,
    Prefer: 'resolution=merge-duplicates,return=representation',
  }
}

export async function pullWorkspaceFromSupabase(config: SupabaseConfig): Promise<WorkspaceData | null> {
  const endpoint = `${config.url}/rest/v1/pinora_workspaces?id=eq.${encodeURIComponent(config.workspaceId)}&select=data`
  const res = await fetch(endpoint, {
    method: 'GET',
    headers: buildHeaders(config),
  })

  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`Supabase pull failed (${res.status}): ${text || res.statusText}`)
  }

  const rows = (await res.json()) as Array<{ data?: WorkspaceData }>
  return rows[0]?.data ?? null
}

export async function pushWorkspaceToSupabase(config: SupabaseConfig, workspace: WorkspaceData): Promise<void> {
  const endpoint = `${config.url}/rest/v1/pinora_workspaces`
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: buildHeaders(config),
    body: JSON.stringify({
      id: config.workspaceId,
      data: workspace,
      updated_at: new Date().toISOString(),
    }),
  })

  if (!res.ok) {
    const text = await res.text().catch(() => '')
    throw new Error(`Supabase push failed (${res.status}): ${text || res.statusText}`)
  }
}
