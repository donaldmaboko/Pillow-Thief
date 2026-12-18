'use client'

import { useCallback, useEffect, useState } from 'react'
import { supabaseBrowser } from '@/lib/supabase-client'
import { updatePlatformSettings } from '@/lib/admin-actions'

type Settings = { commission_bps: number; booking_fee_minor: number; tax_rate_bps: number; updated_at?: string }

export default function SettingsPage() {
  const [settings, setSettings] = useState<Settings | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [notice, setNotice] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      try {
        const db = supabaseBrowser()
        const { data, error: err } = await db.from('platform_settings').select('*').eq('id', true).maybeSingle()
        if (cancelled) return
        if (err) throw new Error(err.message)
        setSettings((data ?? null) as Settings | null)
        setError(null)
      } catch (err) {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Failed to load settings.')
      }
    })()
    return () => {
      cancelled = true
    }
  }, [])

  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    setNotice(null)
    const formData = new FormData(e.currentTarget)
    try {
      await updatePlatformSettings(formData)
      setSettings({
        commission_bps: Number(formData.get('commission_bps')),
        booking_fee_minor: Number(formData.get('booking_fee_minor')),
        tax_rate_bps: Number(formData.get('tax_rate_bps')),
        updated_at: new Date().toISOString(),
      })
      setNotice('Settings saved. New bookings will use these values immediately.')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed.')
    } finally {
      setBusy(false)
    }
  }

  if (error && !settings) {
    return (
      <div>
        <h1>Platform settings</h1>
        <div className="error-banner">Could not load settings: {error}</div>
        <button className="btn" type="button" onClick={() => window.location.reload()}>
          Retry
        </button>
      </div>
    )
  }

  if (!settings) {
    return (
      <div>
        <h1>Platform settings</h1>
        <div className="loading">Loading settings…</div>
      </div>
    )
  }

  return (
    <div>
      <h1>Platform settings</h1>
      <p className="muted">Commission, fees and tax. Changes apply to new bookings immediately and are audit-logged.</p>

      {error ? <div className="error-banner">{error}</div> : null}
      {notice ? <div className="success-banner">{notice}</div> : null}

      <form onSubmit={onSubmit} className="card" style={{ maxWidth: 520 }}>
        <label htmlFor="commission_bps">Platform commission (basis points)</label>
        <input
          id="commission_bps"
          name="commission_bps"
          type="number"
          min={0}
          max={9000}
          defaultValue={settings.commission_bps ?? 1500}
          required
          disabled={busy}
        />
        <p className="muted small">1500 = 15%. Applied to completed bookings (gross minus tax).</p>

        <label htmlFor="booking_fee_minor">Booking fee (thebe)</label>
        <input
          id="booking_fee_minor"
          name="booking_fee_minor"
          type="number"
          min={0}
          defaultValue={settings.booking_fee_minor ?? 2000}
          required
          disabled={busy}
        />
        <p className="muted small">2000 thebe = P20.00 flat per booking. Set 0 to disable.</p>

        <label htmlFor="tax_rate_bps">Tax rate (basis points)</label>
        <input
          id="tax_rate_bps"
          name="tax_rate_bps"
          type="number"
          min={0}
          max={9000}
          defaultValue={settings.tax_rate_bps ?? 1400}
          required
          disabled={busy}
        />
        <p className="muted small">1400 = 14% (Botswana VAT). Confirm applicable rates with your tax advisor.</p>

        <button className="btn" type="submit" style={{ marginTop: 16 }} disabled={busy}>
          {busy ? 'Saving…' : 'Save settings'}
        </button>
      </form>

      <h2>Current values</h2>
      <div className="grid cols-3">
        <div className="card stat">
          <span className="label">Commission</span>
          <span className="value">{(settings.commission_bps ?? 0) / 100}%</span>
        </div>
        <div className="card stat">
          <span className="label">Booking fee</span>
          <span className="value">P{((settings.booking_fee_minor ?? 0) / 100).toFixed(2)}</span>
        </div>
        <div className="card stat">
          <span className="label">Tax</span>
          <span className="value">{(settings.tax_rate_bps ?? 0) / 100}%</span>
        </div>
      </div>
    </div>
  )
}
