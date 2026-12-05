import { focusFirstInvalid } from './focusInvalid'

test('focuses the first enabled invalid field when the first error is on a disabled one', async () => {
  document.body.innerHTML = `
    <form>
      <select aria-invalid="true" disabled></select>
      <input id="amount" aria-invalid="true" />
      <button type="submit">Save</button>
    </form>`
  const button = document.querySelector('button')!
  button.focus()
  focusFirstInvalid({}, { target: document.querySelector('form') } as never)
  await new Promise((r) => requestAnimationFrame(r))
  expect(document.activeElement?.id).toBe('amount')
})

test('leaves focus alone when it is already on an invalid field', async () => {
  document.body.innerHTML = `<form><input id="a" aria-invalid="true" /><input id="b" aria-invalid="true" /></form>`
  ;(document.getElementById('b') as HTMLInputElement).focus()
  focusFirstInvalid({}, { target: document.querySelector('form') } as never)
  await new Promise((r) => requestAnimationFrame(r))
  expect(document.activeElement?.id).toBe('b')
})
