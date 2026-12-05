import { Search } from 'lucide-react'
import { TextField } from './Field'

export function SearchInput({ value, onChange, label, placeholder }: { value: string; onChange: (v: string) => void; label: string; placeholder?: string }) {
  return (
    <TextField
      type="search"
      label={label}
      hideLabel
      placeholder={placeholder ?? label}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      prefix={<Search className="size-4" aria-hidden />}
      wrapperClassName="w-full sm:w-64"
    />
  )
}
