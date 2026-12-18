'use client'

import { useCallback, useEffect, useState } from 'react'
import { supabaseBrowser } from '@/lib/supabase-client'
import { formatMoney, money } from '@pillow-thief/shared'

type Stat = { label: string; value: string; danger?: boolean; success?: boolean; warn?: boolean }

type QueryResult = { error: { message: string } | null }

export default function OverviewPage() {
  const [stats, setStats] = useState<Stat[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [reload, setReload] = useState(0)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const db = supabaseBrowser()
        const results = await Promise.all([
          db.from('profiles').select('id', { count: 'exact', head: true }).eq('role', 'client').is('deactivated_at', null),
          db.from('provider_profiles').select('provider_id', { count: 'exact', head: true }),
          db.from('provider_applications').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
          db.from('bookings').select('id', { count: 'exact', head: true }).in('status', ['pending_payment', 'pending_approval', 'confirmed', 'in_progress']),
          db.from('bookings').select('id', { count: 'exact', head: true }).eq('status', 'completed'),
          db.from('bookings').select('id', { count: 'exact', head: true }).eq('status', 'cancelled'),
          db.from('payments').select('amount_minor').eq('status', 'captured'),
          db.from('bookings').select('commission_minor').eq('status', 'completed'),
          db.from('refunds').select('amount_minor').in('status', ['succeeded', 'processing']),
          db.from('disputes').select('id', { count: 'exact', head: true }).eq('status', 'open'),
          db.from('reports').select('id', { count: 'exact', head: true }).eq('status', 'open'),
        ])
        if (cancelled) return

        const failed = (results as QueryResult[]).find((r) => r.error)
        if (failed) throw new Error(failed.error?.message ?? 'Query failed')

        const [
          clients,
          providers,
          pendingVerifications,
          activeBookings,
          completedBookings,
          cancelledBookings,
          gmv,
          revenue,
          refunds,
          openDisputes,
          openReports,
        ] = results

        const grossMinor = (gmv.data ?? []).reduce((s, p) => s + p.amount_minor, 0)
        const revenueMinor = (revenue.data ?? []).reduce((s, b) => s + b.commission_minor, 0)
        const refundMinor = (refunds.data ?? []).reduce((s, r) => s + r.amount_minor, 0)
        const bwp = (minor: number) => formatMoney(money(minor, 'BWP'))

        const next: Stat[] = [
          { label: 'Total clients', value: String(clients.count ?? 0) },
          { label: 'Total providers', value: String(providers.count ?? 0) },
          { label: 'Pending verifications', value: String(pendingVerifications.count ?? 0), warn: (pendingVerifications.count ?? 0) > 0 },
          { label: 'Active bookings', value: String(activeBookings.count ?? 0) },
          { label: 'Completed bookings', value: String(completedBookings.count ?? 0) },
          { label: 'Cancelled bookings', value: String(cancelledBookings.count ?? 0) },
          { label: 'Gross booking value', value: bwp(grossMinor) },
          { label: 'Platform revenue', value: bwp(revenueMinor), success: true },
          { label: 'Refunds', value: bwp(refundMinor), danger: refundMinor > 0 },
          { label: 'Open disputes', value: String(openDisputes.count ?? 0), danger: (openDisputes.count ?? 0) > 0 },
          { label: 'Open safety reports', value: String(openReports.count ?? 0), danger: (openReports.count ?? 0) > 0 },
        ]
        setStats(next)
        setError(null)
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load metrics.')
      }
    })()
    return () => {
      cancelled = true
    }
  }, [reload])

  if (error) {
    return (
      <div>
        <h1>Overview</h1>
        <div className="error-banner">Could not load metrics: {error}</div>
        <button className="btn" type="button" onClick={() => setReload((r) => r + 1)}>
          Retry
        </button>
      </div>
    )
  }

  if (!stats) {
    return (
      <div>
        <h1>Overview</h1>
        <div className="loading">Loading live metrics…</div>
      </div>
    )
  }

  return (
    <div>
      <div className="row" style={{ justifyContent: 'space-between' }}>
        <div>
          <h1>Overview</h1>
          <p className="muted">Live operational metrics for Pillow Thief · Gaborone (BWP)</p>
        </div>
        <button className="btn secondary" type="button" onClick={() => setReload((r) => r + 1)}>
          Refresh
        </button>
      </div>
      <div className="grid cols-4" style={{ marginTop: 16 }}>
        {stats.map((s) => (
          <div key={s.label} className="card stat">
            <span className="label">{s.label}</span>
            <span className={`value ${s.danger ? 'danger' : s.success ? 'success' : s.warn ? 'warn' : ''}`}>{s.value}</span>
          </div>
        ))}
      </div>
      <p className="muted small" style={{ marginTop: 16 }}>
        Metrics are computed from live tables at render time. No figures are estimated or fabricated.
      </p>
    </div>
  )
}
