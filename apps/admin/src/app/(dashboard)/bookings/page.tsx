import { BookingsClient } from './bookings-client'

/**
 * Server shell for the bookings filter: reads the status filter from the URL
 * (no data fetching happens on the server) and hands it to the client
 * component that queries Supabase from the browser.
 */
export default async function BookingsPage({ searchParams }: { searchParams: Promise<{ status?: string; q?: string }> }) {
  const params = await searchParams
  return <BookingsClient status={params.status} />
}
