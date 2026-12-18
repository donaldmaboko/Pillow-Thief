'use client'

import Link from 'next/link'
import { useCallback, useEffect, useState } from 'react'
import { supabaseBrowser } from '@/lib/supabase-client'
import { formatMoney, money } from '@pillow-thief/shared'

const STATUS_PILL: Record<string, string> = {
  confirmed: 'ok',
  completed: 'ok',
  in_progress: 'warn',
  pending_payment: 'warn',
  pending_approval: 'warn',
  disputed: 'bad',
  cancelled: 'bad',
  declined: 'bad',
  expired: 'muted',
  draft: 'muted',
}

const STATUSES = ['all', 'pending_payment', 'pending_approval', 'confirmed', 'in_progress', 'completed', 'cancelled', 'declined', 'disputed']

export function BookingsClient({ status }: { status?: string }) {
  const [bookings, setBookings] = useState<Record<string, any>[] | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const db = supabaseBrowser()
        let query = db
          .from('bookings')
          .select('*, provider_profiles(display_name), profiles!bookings_client_id_fkey(display_name), provider_services(title)')
          .order('starts_at', { ascending: false })
          .limit(100)
        if (status) query = query.eq('status', status)
        const { data, error: err } = await query
        if (cancelled) return
        if (err) throw new Error(err.message)
        setBookings((data ?? []) as Record<string, any>[])
        setError(null)
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load bookings.')
      }
    })()
    return () => {
      cancelled = true
    }
  }, [status])

  const fmt = (iso: string) =>
    new Date(iso).toLocaleString('en-BW', { timeZone: 'Africa/Gaborone', dateStyle: 'medium', timeStyle: 'short' })

  return (
    <div>
      <h1>Bookings</h1>
      <p className="muted">Every booking with status, participants and exact amounts (BWP).</p>

      {error ? <div className="error-banner">{error}</div> : null}

      <div className="row" style={{ margin: '12px 0 16px' }}>
        {STATUSES.map((s) => (
          <Link
            key={s}
            href={s === 'all' ? '/bookings' : `/bookings?status=${s}`}
            className={`pill ${status === s || (s === 'all' && !status) ? 'ok' : 'muted'}`}
          >
            {s}
          </Link>
        ))}
      </div>

      {bookings === null ? (
        <div className="loading">Loading bookings…</div>
      ) : bookings.length === 0 ? (
        <div className="empty">No bookings match this filter.</div>
      ) : (
        <div className="card" style={{ padding: 0, overflowX: 'auto' }}>
          <table>
            <thead>
              <tr>
                <th>When (CAT)</th>
                <th>Client</th>
                <th>Provider</th>
                <th>Service</th>
                <th>Status</th>
                <th>Total</th>
                <th>Commission</th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((b) => (
                <tr key={b.id}>
                  <td>
                    {fmt(b.starts_at)}
                    <div className="muted small">
                      {b.duration_min} min · {b.meeting_arrangement.replace('_', ' ')}
                    </div>
                  </td>
                  <td>{b.profiles?.display_name ?? b.client_id.slice(0, 8)}</td>
                  <td>{b.provider_profiles?.display_name ?? b.provider_id.slice(0, 8)}</td>
                  <td>{b.provider_services?.title ?? b.service_id.slice(0, 8)}</td>
                  <td>
                    <span className={`pill ${STATUS_PILL[b.status] ?? 'muted'}`}>{b.status}</span>
                  </td>
                  <td>{formatMoney(money(b.total_minor, b.currency))}</td>
                  <td className="muted">{formatMoney(money(b.commission_minor, b.currency))}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
