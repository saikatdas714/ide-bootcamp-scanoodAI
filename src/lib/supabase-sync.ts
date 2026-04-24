// src/lib/supabase-sync.ts
// Helpers for reading and writing the single `app_state` row in Supabase.

import { supabase, APP_STATE_TABLE, APP_STATE_ROW_ID } from './supabaseClient'

export interface AppStatePayload {
  currentScreen:     string
  activeTab:         string
  userProfile:       Record<string, unknown> | null
  foodLogs:          unknown[]
  waterGlasses:      number
  weightLog:         unknown[]
  isPremium:         boolean
  monthlySnapshots:  unknown[]
  burnedCalories?:   number
}

/**
 * Persist the full app state to Supabase.
 * Returns { error } — null error means success.
 */
export async function syncStateToSupabase(
  payload: AppStatePayload,
): Promise<{ error: string | null }> {
  if (!supabase) return { error: null } // no-op when Supabase is unavailable

  const { error } = await supabase
    .from(APP_STATE_TABLE)
    .upsert(
      {
        id:         APP_STATE_ROW_ID,
        state:      payload,
        updated_at: new Date().toISOString(),
      },
      { onConflict: 'id' },
    )

  if (error) {
    console.error('[supabase-sync] upsert error:', error.message)
    return { error: error.message }
  }
  return { error: null }
}

/**
 * Fetch the app state row from Supabase.
 * Returns the `state` object on success, or null on failure / not found.
 */
export async function fetchStateFromSupabase(): Promise<AppStatePayload | null> {
  if (!supabase) return null

  const { data, error } = await supabase
    .from(APP_STATE_TABLE)
    .select('*')
    .eq('id', APP_STATE_ROW_ID)
    .single()

  if (error || !data) return null

  // The row stores the payload inside `data.state` as a JSON object
  const state = typeof data.state === 'object' && data.state !== null
    ? data.state
    : data

  return state as AppStatePayload
}
