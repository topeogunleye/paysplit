/**
 * One-shot "show the Welcome modal" flag set at the end of signup.
 * Kept out of router state because the public-route guard redirects at the
 * same moment the session starts, which would drop navigation state.
 * Read is side-effect free (safe under StrictMode); cleared when the modal closes.
 */
const KEY = 'paysplit.welcome'

export const markWelcome = () => sessionStorage.setItem(KEY, '1')
export const hasWelcome = () => sessionStorage.getItem(KEY) === '1'
export const clearWelcome = () => sessionStorage.removeItem(KEY)
