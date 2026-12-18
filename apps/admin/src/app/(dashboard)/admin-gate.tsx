'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useEffect, useState, type ReactNode } from 'react'
import { supabaseBrowser } from '@/lib/supabase-client'
import { LogoutButton } from './logout-button'

type Phase = 'checking' | 'unverified' | 'denied' | 'ready'

const NAV = [
  { href: '/overview', label: 'Overview' },
  { href: '/providers', label: 'Providers & verification' },
  { href: '/bookings', label: 'Bookings' },
  { href: '/payments', label: 'Payments & payouts' },
  { href: '/moderation', label: 'Moderation & safety' },
  { href: '/settings', label: 'Platform settings' },
]

/**
 * Client-side guard + shell for the admin dashboard.
 *
 * Verifies the browser session belongs to a profile with role=admin before
 * rendering any dashboard content. Without a session it redirects to /login;
 * without the admin role it shows an access-denied screen. (The database is
 * the real gate — RLS `is_admin()` policies reject everything else.)
 */
export function AdminGate({ children }: { children: ReactNode }) {
  const router = useRouter()
  const [phase, setPhase] = useState<Phase>('checking')
  const [message, setMessage] = useState('')
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      const sb = supabaseBrowser()
      const { data } = await sb.auth.getSession()
      if (cancelled) return
      if (!data.session) {
        router.replace('/login')
        return
      }
      const { data: profile, error } = await sb
        .from('profiles')
        .select('role')
        .eq('id', data.session.user.id)
        .maybeSingle()
      if (cancelled) return
      if (error) {
        setMessage(error.message)
        setPhase('unverified')
        return
      }
      setPhase(profile?.role === 'admin' ? 'ready' : 'denied')
    })()
    return () => {
      cancelled = true
    }
  }, [router, attempt])

  if (phase === 'checking') {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="loading">Checking administrator access…</div>
      </div>
    )
  }

  if (phase === 'unverified') {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="card" style={{ width: 420, maxWidth: '92vw', textAlign: 'center' }}>
          <h1>Couldn’t verify access</h1>
          <div className="error-banner" style={{ textAlign: 'left' }}>{message}</div>
          <div className="row" style={{ justifyContent: 'center' }}>
            <button className="btn" type="button" onClick={() => { setMessage(''); setPhase('checking'); setAttempt((a) => a + 1) }}>
              Try again
            </button>
            <LogoutButton />
          </div>
        </div>
      </div>
    )
  }

  if (phase === 'denied') {
    return (
      <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div className="card" style={{ width: 420, maxWidth: '92vw', textAlign: 'center' }}>
          <h1>Access denied</h1>
          <p className="muted">This account does not have administrator privileges.</p>
          <div style={{ marginTop: 12 }}>
            <LogoutButton />
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="brand">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo-on-dark.svg" alt="Pillow Thief" width={158} height={37} />
        </div>
        {NAV.map((item) => (
          <Link key={item.href} href={item.href}>
            {item.label}
          </Link>
        ))}
        <div className="spacer" style={{ flex: 1 }} />
        <div className="muted small" style={{ padding: '0 12px 8px', color: 'var(--beige)' }}>
          Signed in as admin
        </div>
        <LogoutButton sidebar />
      </aside>
      <main className="main">{children}</main>
    </div>
  )
}
