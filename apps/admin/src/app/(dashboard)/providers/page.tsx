'use client'

import { useCallback, useEffect, useState } from 'react'
import { supabaseBrowser } from '@/lib/supabase-client'
import { decideApplication, setProviderStatus } from '@/lib/admin-actions'
import { formatMoney, money } from '@pillow-thief/shared'

type Row = Record<string, any> & { profiles?: { display_name?: string } | null }

export default function ProvidersPage() {
  const [applications, setApplications] = useState<Row[] | null>(null)
  const [providers, setProviders] = useState<Row[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [reload, setReload] = useState(0)

  const load = useCallback(async () => {
    try {
      const db = supabaseBrowser()
      const [appsRes, provRes] = await Promise.all([
        db.from('provider_applications').select('*, profiles(display_name)').order('created_at', { ascending: true }),
        db.from('provider_profiles').select('*, profiles(display_name, created_at)').order('created_at', { ascending: false }),
      ])
      if (appsRes.error) throw new Error(appsRes.error.message)
      if (provRes.error) throw new Error(provRes.error.message)
      setApplications((appsRes.data ?? []) as Row[])
      setProviders((provRes.data ?? []) as Row[])
      setError(null)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load providers.')
    }
  }, [])

  useEffect(() => {
    load()
  }, [load, reload])

  const run = async (formData: FormData, action: (fd: FormData) => Promise<unknown>) => {
    setBusy(true)
    setError(null)
    try {
      await action(formData)
      await load()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed.')
    } finally {
      setBusy(false)
    }
  }

  const loading = applications === null || providers === null

  return (
    <div>
      <h1>Providers & verification</h1>
      <p className="muted">Review applications, verify identities, and manage provider status.</p>

      {error ? <div className="error-banner">{error}</div> : null}

      {loading ? (
        <div className="loading">Loading applications…</div>
      ) : (
        <>
          <h2>Pending applications ({applications.filter((a) => a.status === 'pending').length})</h2>
          {applications.length === 0 ? (
            <div className="empty">No applications yet.</div>
          ) : (
            <div className="card" style={{ padding: 0, overflowX: 'auto' }}>
              <table>
                <thead>
                  <tr>
                    <th>Applicant</th>
                    <th>Legal name</th>
                    <th>DOB</th>
                    <th>City</th>
                    <th>Base price</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {applications.map((a) => (
                    <tr key={a.id}>
                      <td>
                        <strong>{a.display_name}</strong>
                        <div className="muted small">{a.bio?.slice(0, 90)}…</div>
                        <div className="muted small">Boundaries: {a.boundaries?.slice(0, 90)}…</div>
                      </td>
                      <td>{a.legal_name}</td>
                      <td>{a.date_of_birth}</td>
                      <td>{a.city}</td>
                      <td>{formatMoney(money(a.base_price_60_minor, 'BWP'))}/60m</td>
                      <td>
                        <span className={`pill ${a.status === 'pending' ? 'warn' : a.status === 'verified' ? 'ok' : a.status === 'rejected' ? 'bad' : 'muted'}`}>
                          {a.status}
                        </span>
                      </td>
                      <td>
                        {a.status === 'pending' ? (
                          <div className="row">
                            <form
                              onSubmit={(e) => {
                                e.preventDefault()
                                run(new FormData(e.currentTarget), decideApplication)
                              }}
                            >
                              <input type="hidden" name="application_id" value={a.id} />
                              <input type="hidden" name="action" value="approve" />
                              <button className="btn small" type="submit" disabled={busy}>
                                Approve
                              </button>
                            </form>
                            <form
                              onSubmit={(e) => {
                                e.preventDefault()
                                run(new FormData(e.currentTarget), decideApplication)
                              }}
                            >
                              <input type="hidden" name="application_id" value={a.id} />
                              <input type="hidden" name="action" value="reject" />
                              <button className="btn small danger" type="submit" disabled={busy}>
                                Reject
                              </button>
                            </form>
                            <form
                              onSubmit={(e) => {
                                e.preventDefault()
                                run(new FormData(e.currentTarget), decideApplication)
                              }}
                            >
                              <input type="hidden" name="application_id" value={a.id} />
                              <input type="hidden" name="action" value="request_more_info" />
                              <button className="btn small secondary" type="submit" disabled={busy}>
                                More info
                              </button>
                            </form>
                          </div>
                        ) : (
                          <span className="muted small">{a.review_note ? `Note: ${a.review_note}` : '—'}</span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <h2>All providers ({providers.length})</h2>
          {providers.length === 0 ? (
            <div className="empty">No provider profiles yet.</div>
          ) : (
            <div className="card" style={{ padding: 0, overflowX: 'auto' }}>
              <table>
                <thead>
                  <tr>
                    <th>Provider</th>
                    <th>City</th>
                    <th>Verification</th>
                    <th>Published</th>
                    <th>Rating</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {providers.map((p) => (
                    <tr key={p.provider_id}>
                      <td>
                        <strong>{p.profiles?.display_name ?? p.provider_id}</strong>
                        <div className="muted small">{p.headline?.slice(0, 80)}</div>
                      </td>
                      <td>{p.city}</td>
                      <td>
                        <span className={`pill ${p.verification === 'verified' ? 'ok' : p.verification === 'suspended' ? 'bad' : 'warn'}`}>
                          {p.verification}
                        </span>
                      </td>
                      <td>{p.published ? 'Yes' : 'No'}</td>
                      <td>{p.avg_rating != null ? `${p.avg_rating} (${p.review_count})` : '—'}</td>
                      <td>
                        <div className="row">
                          {p.verification !== 'suspended' ? (
                            <form
                              onSubmit={(e) => {
                                e.preventDefault()
                                run(new FormData(e.currentTarget), setProviderStatus)
                              }}
                            >
                              <input type="hidden" name="provider_id" value={p.provider_id} />
                              <input type="hidden" name="action" value="suspend" />
                              <button className="btn small danger" type="submit" disabled={busy}>
                                Suspend
                              </button>
                            </form>
                          ) : (
                            <form
                              onSubmit={(e) => {
                                e.preventDefault()
                                run(new FormData(e.currentTarget), setProviderStatus)
                              }}
                            >
                              <input type="hidden" name="provider_id" value={p.provider_id} />
                              <input type="hidden" name="action" value="reinstate" />
                              <button className="btn small" type="submit" disabled={busy}>
                                Reinstate
                              </button>
                            </form>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </>
      )}
    </div>
  )
}
