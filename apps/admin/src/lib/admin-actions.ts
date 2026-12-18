'use client'

/**
 * Client-side admin operations.
 *
 * Every call runs in the browser with the signed-in administrator's JWT.
 * Authorization is enforced by the database (RLS `is_admin()` policies) and
 * by the Edge Functions (which re-check the role server-side) — the same
 * pattern the mobile admin console uses. The service-role key is never used
 * by this app, so it never needs to live in the dashboard's environment.
 *
 * These functions replace the former server actions: they keep the same
 * FormData signatures, but pages must refresh their own state after a call
 * (there is no `revalidatePath` on the client).
 */

import { supabaseBrowser } from './supabase-client'

type FunctionErrorBody = { error?: { message?: string } }

async function callFunction(fn: string, body: object) {
  const sb = supabaseBrowser()
  const { data } = await sb.auth.getSession()
  const token = data.session?.access_token
  if (!token) throw new Error('Session expired — sign in again.')
  const res = await fetch(`${process.env.NEXT_PUBLIC_SUPABASE_URL}/functions/v1/${fn}`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
      Authorization: `Bearer ${token}`,
    },
    body: JSON.stringify(body),
  })
  const json = (await res.json().catch(() => ({}))) as FunctionErrorBody
  if (!res.ok) throw new Error(json?.error?.message ?? `Action failed (${res.status})`)
  return json
}

export async function decideApplication(formData: FormData) {
  const action = String(formData.get('action'))
  const applicationId = String(formData.get('application_id'))
  const note = String(formData.get('note') ?? '')
  await callFunction('admin-verification', {
    action: action as 'approve' | 'reject' | 'request_more_info',
    application_id: applicationId,
    note: note || undefined,
  })
}

export async function setProviderStatus(formData: FormData) {
  const action = String(formData.get('action'))
  const providerId = String(formData.get('provider_id'))
  await callFunction('admin-verification', {
    action: action as 'suspend' | 'reinstate',
    provider_id: providerId,
  })
}

export async function updatePlatformSettings(formData: FormData) {
  const sb = supabaseBrowser()
  const commissionBps = Number(formData.get('commission_bps'))
  const bookingFeeMinor = Number(formData.get('booking_fee_minor'))
  const taxRateBps = Number(formData.get('tax_rate_bps'))
  if (!Number.isInteger(commissionBps) || !Number.isInteger(bookingFeeMinor) || !Number.isInteger(taxRateBps)) {
    throw new Error('All settings must be whole numbers.')
  }
  const { error } = await sb
    .from('platform_settings')
    .update({
      commission_bps: commissionBps,
      booking_fee_minor: bookingFeeMinor,
      tax_rate_bps: taxRateBps,
      updated_at: new Date().toISOString(),
    })
    .eq('id', true)
  if (error) throw new Error(error.message)
}

export async function updateReportStatus(formData: FormData) {
  const sb = supabaseBrowser()
  const reportId = String(formData.get('report_id'))
  const status = String(formData.get('status'))
  const note = String(formData.get('note') ?? '')
  const { error } = await sb
    .from('reports')
    .update({
      status,
      resolution_note: note || null,
      resolved_at: ['resolved', 'dismissed'].includes(status) ? new Date().toISOString() : null,
    })
    .eq('id', reportId)
  if (error) throw new Error(error.message)
}

export async function resolveDispute(formData: FormData) {
  const sb = supabaseBrowser()
  const disputeId = String(formData.get('dispute_id'))
  const note = String(formData.get('note') ?? '')
  const { error } = await sb
    .from('disputes')
    .update({ status: 'resolved', resolution_note: note || null, resolved_at: new Date().toISOString() })
    .eq('id', disputeId)
  if (error) throw new Error(error.message)
}

export async function runPayouts(formData: FormData) {
  const periodStart = String(formData.get('period_start'))
  const periodEnd = String(formData.get('period_end'))
  return callFunction('payouts-run', { period_start: periodStart, period_end: periodEnd })
}
