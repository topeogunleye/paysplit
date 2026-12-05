/** Only allow same-origin relative redirects (prevents open-redirect via ?next=). */
export function safeNext(next: string | null) {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return '/'
  return next
}
