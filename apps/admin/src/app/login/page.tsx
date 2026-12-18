import { LoginForm } from './login-form'

export default function LoginPage() {
  return (
    <div className="auth-shell">
      <div className="card stitched" style={{ width: 380, maxWidth: '92vw' }}>
        <div style={{ textAlign: 'center', marginBottom: 8 }}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img className="auth-logo" src="/logo.svg" alt="Pillow Thief" width={230} height={54} />
          <div className="muted small">Administrative sign in</div>
        </div>
        <LoginForm />
        <p className="muted small" style={{ marginTop: 16 }}>
          Access is restricted to authorised administrators. All admin actions are audit-logged.
        </p>
      </div>
    </div>
  )
}
