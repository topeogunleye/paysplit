import { QueryCache, QueryClient } from '@tanstack/react-query'
import { isApiError } from '@/api/client'

export const queryClient = new QueryClient({
  queryCache: new QueryCache(),
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      refetchOnWindowFocus: true,
      // Retry only what can plausibly succeed on retry: network blips and 5xx.
      retry: (count, err) => {
        if (isApiError(err) && err.status >= 400 && err.status < 500 && err.status !== 408) return false
        return count < 2
      },
      retryDelay: (n) => Math.min(1000 * 2 ** n, 5000),
    },
    mutations: { retry: false },
  },
})
