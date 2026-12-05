import type { BaseSyntheticEvent } from 'react'

/**
 * react-hook-form's onInvalid handler. RHF focuses the first field with an error, but a disabled
 * field (e.g. a destination picker with nothing left to choose) can't take focus, which strands
 * keyboard and screen-reader users on the submit button. Fall back to the first invalid field
 * in the form that can be focused.
 */
export function focusFirstInvalid(_errors: unknown, event?: BaseSyntheticEvent) {
  const form = (event?.target as HTMLElement | undefined)?.closest?.('form')
  if (!form) return
  requestAnimationFrame(() => {
    const active = document.activeElement
    if (active && form.contains(active) && active.getAttribute('aria-invalid') === 'true') return
    form.querySelector<HTMLElement>('[aria-invalid="true"]:not(:disabled)')?.focus()
  })
}
