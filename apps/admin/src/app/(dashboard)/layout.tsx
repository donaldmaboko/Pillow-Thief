import { AdminGate } from './admin-gate'

/**
 * Dashboard shell. Authentication/authorization is checked in the browser by
 * AdminGate (session + role via RLS-visible profile read); the database is
 * the authoritative gate for every query and mutation that follows.
 */
export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <AdminGate>{children}</AdminGate>
}
