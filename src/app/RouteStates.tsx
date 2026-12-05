import { Link, useRouteError } from 'react-router'
import { Button } from '@/components/ui/Button'

export function RouteError() {
  const error = useRouteError()
  if (import.meta.env.DEV) console.error(error)
  return (
    <div role="alert" className="mx-auto max-w-md px-6 py-24 text-center">
      <h1 className="text-xl font-semibold">Something went wrong</h1>
      <p className="mt-2 text-sm text-ink-500">This page hit an unexpected error. Your money and rules are not affected.</p>
      <div className="mt-6 flex justify-center gap-2">
        <Button variant="secondary" onClick={() => window.location.reload()}>Reload</Button>
        <Link to="/" className="inline-flex h-11 items-center rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white">Go to dashboard</Link>
      </div>
    </div>
  )
}

export function NotFound() {
  return (
    <div className="mx-auto max-w-md px-6 py-24 text-center">
      <p className="text-sm font-semibold text-brand-700">404</p>
      <h1 className="mt-2 text-2xl font-semibold">Page not found</h1>
      <p className="mt-2 text-sm text-ink-500">The page you're looking for doesn't exist or was moved.</p>
      <Link to="/" className="mt-6 inline-flex h-11 items-center rounded-lg bg-brand-600 px-4 text-sm font-semibold text-white">Back to dashboard</Link>
    </div>
  )
}
