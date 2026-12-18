'use client'

import { useCallback, useEffect, useState } from 'react'
import { supabaseBrowser } from '@/lib/supabase-client'
import { runPayouts } from '@/lib/admin-actions'
import { formatMoney, money } from '@pillow-thief/shared'

type Row = Record<string, any> & { profiles?: { display_name?: string } | null }

export default function PaymentsPage() {
  const [payments, setPayments] = useState<Row[] | null>(null)
  const [refunds, setRefunds] = useState<Row[] | null>(null)
  const [payouts, setPayouts] = useState<Row[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [reload, setReload] = useState(0)

  const load = useCallback(async () => {
    try {
      const db = supabaseBrowser()
      const [payRes, refRes, outRes] = await Promise.all([
        db.from('payments').select('*, bookings(provider_profiles(display_name))').order('created_at', { ascending: false }).limit(80),
        db.from('refunds').select('*').order('created_at', { ascending: false }).limit(40),
        db.from('provider_payouts').select('*, profiles(display_name)').order('period_end', { ascending: false }).limit(40),
      ])
      if (payRes.error) throw new Error(payRes.error.message)
      if (refRes.error) throw new Error(refRes.error.message)
      if (outRes.error) throw new Error(outRes.error.message)
      setPayments((payRes.data ?? []) as Row[])
      setRefunds((refRes.data ?? []) as Row[])
      setPayouts((outRes.data ?? []) as Row[])
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load payments.')
    }
  }, [])

  useEffect(() => {
    load()
  }, [load, reload])

  const fmt = (iso: string) => new Date(iso).toLocaleString('en-BW', { timeZone: 'Africa/Gaborone', dateStyle: 'medium', timeStyle: 'short' })
  const bwp = (minor: number, cur = 'BWP') => formatMoney(money(minor, cur))

  const onGeneratePayouts = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setNotice(null)
    try {
      const result = (await runPayouts(new FormData(e.currentTarget))) as { payouts_created?: number; providers?: number }
      setNotice(`Created ${result.payouts_created ?? 0} payout record(s) across ${result.providers ?? 0} provider(s).`)
      setReload((r) => r + 1)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Payout run failed.')
    } finally {
      setBusy(false)
    }
  }

  const loading = payments === null || refunds === null || payouts === null

  return (
    <div>
      <h1>Payments & payouts</h1>
      <p className="muted">Transaction ledger, refunds, and provider payout records. Amounts are exact minor-unit totals.</p>

      {error ? <div className="error-banner">{error}</div> : null}
      {notice ? <div className="success-banner">{notice}</div> : null}

      {loading ? (
        <div className="loading">Loading ledger…</div>
      ) : (
        <>
          <h2>Transactions</h2>
          <div className="card" style={{ padding: 0, overflowX: 'auto' }}>
            <table>
              <thead>
                <tr>
                  <th>Created</th>
                  <th>Gateway</th>
                  <th>Status</th>
                  <th>Amount</th>
                  <th>Intent</th>
                </tr>
              </thead>
              <tbody>
                {payments.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="empty">
                      No payments recorded.
                    </td>
                  </tr>
                ) : (
                  payments.map((p) => (
                    <tr key={p.id}>
                      <td>{fmt(p.created_at)}</td>
                      <td>{p.gateway}</td>
                      <td>
                        <span className={`pill ${p.status === 'captured' ? 'ok' : p.status === 'failed' || p.status === 'refunded' ? 'bad' : 'warn'}`}>
                          {p.status}
                        </span>
                      </td>
                      <td>{bwp(p.amount_minor, p.currency)}</td>
                      <td className="muted small">{p.gateway_intent_id ?? '—'}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <h2>Refunds</h2>
          <div className="card" style={{ padding: 0, overflowX: 'auto' }}>
            <table>
              <thead>
                <tr>
                  <th>Created</th>
                  <th>Status</th>
                  <th>Amount</th>
                  <th>Reason</th>
                </tr>
              </thead>
              <tbody>
                {refunds.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="empty">
                      No refunds recorded.
                    </td>
                  </tr>
                ) : (
                  refunds.map((r) => (
                    <tr key={r.id}>
                      <td>{fmt(r.created_at)}</td>
                      <td>
                        <span className={`pill ${r.status === 'succeeded' ? 'ok' : r.status === 'failed' ? 'bad' : 'warn'}`}>{r.status}</span>
                      </td>
                      <td>{bwp(r.amount_minor, r.currency)}</td>
                      <td className="muted small">{r.reason}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>

          <h2>Payouts</h2>
          <form onSubmit={onGeneratePayouts} className="card row" style={{ marginBottom: 12 }}>
            <label style={{ margin: 0 }}>
              From <input type="date" name="period_start" required style={{ marginTop: 4 }} disabled={busy} />
            </label>
            <label style={{ margin: 0 }}>
              To <input type="date" name="period_end" required style={{ marginTop: 4 }} disabled={busy} />
            </label>
            <button className="btn" type="submit" disabled={busy}>
              {busy ? 'Generating…' : 'Generate payouts for period'}
            </button>
          </form>
          <div className="card" style={{ padding: 0, overflowX: 'auto' }}>
            <table>
              <thead>
                <tr>
                  <th>Period</th>
                  <th>Provider</th>
                  <th>Gross</th>
                  <th>Commission</th>
                  <th>Refunds</th>
                  <th>Net</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {payouts.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="empty">
                      No payouts generated yet.
                    </td>
                  </tr>
                ) : (
                  payouts.map((p) => (
                    <tr key={p.id}>
                      <td>
                        {p.period_start} → {p.period_end}
                      </td>
                      <td>{p.profiles?.display_name ?? p.provider_id.slice(0, 8)}</td>
                      <td>{bwp(p.gross_minor)}</td>
                      <td className="muted">−{bwp(p.commission_minor)}</td>
                      <td className="muted">−{bwp(p.refunds_minor)}</td>
                      <td>
                        <strong>{bwp(p.net_minor)}</strong>
                      </td>
                      <td>
                        <span className={`pill ${p.status === 'paid' ? 'ok' : p.status === 'failed' ? 'bad' : 'warn'}`}>{p.status}</span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </>
      )}
    </div>
  )
}
