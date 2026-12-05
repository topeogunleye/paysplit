import * as RS from '@radix-ui/react-switch'
import { cn } from '@/lib/cn'

export function Switch({ checked, onCheckedChange, label, disabled, id }: {
  checked: boolean; onCheckedChange: (v: boolean) => void; label: string; disabled?: boolean; id?: string
}) {
  return (
    <RS.Root
      id={id}
      checked={checked}
      onCheckedChange={onCheckedChange}
      disabled={disabled}
      aria-label={label}
      className={cn(
        'relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors disabled:opacity-50',
        checked ? 'bg-brand-600' : 'bg-ink-300',
      )}
    >
      <RS.Thumb className="block size-5 translate-x-0.5 rounded-full bg-white shadow transition-transform data-[state=checked]:translate-x-[22px]" />
    </RS.Root>
  )
}
