import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router'
import { QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'sonner'
import { queryClient } from '@/app/queryClient'
import { router } from '@/app/router'
import { hasSession, subscribe } from '@/auth/session'
import './index.css'

// When the session ends (sign-out, expiry, another tab), drop all cached user data.
let hadSession = hasSession()
subscribe(() => {
  const now = hasSession()
  if (hadSession && !now) queryClient.clear()
  hadSession = now
})

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster position="top-center" richColors closeButton toastOptions={{ duration: 5000 }} />
    </QueryClientProvider>
  </StrictMode>,
)
