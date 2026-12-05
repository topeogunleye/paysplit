import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { authApi } from '@/api/endpoints'
import { endSession } from './session'

export function useSignOut() {
  const qc = useQueryClient()
  const [pending, setPending] = useState(false)
  async function signOut() {
    setPending(true)
    try {
      await authApi.logout() // revokes tokens server-side on every device
    } catch {
      /* still sign out locally if the network call fails */
    } finally {
      endSession('signed_out')
      qc.clear() // never leave one user's data cached for the next
      setPending(false)
    }
  }
  return { signOut, pending }
}
