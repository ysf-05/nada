import { useState } from 'react'
import { btn } from './bits'

export default function NumberField({
  label,
  id,
  value,
  onChange,
  min = 0,
  max = 1000000,
}: {
  label: string
  id: string
  value: number
  onChange: (x: number) => void
  min?: number
  max?: number
}) {
  const [draft, setDraft] = useState<string | null>(null)
  return (
    <label className="block min-w-0 text-sm">
      {label}
      <input
        className={btn.input + ' mt-1.5 invalid:border-rose-300'}
        type="number"
        inputMode="decimal"
        min={min}
        max={max}
        step="any"
        required
        data-testid={id}
        value={draft ?? value}
        onFocus={(e) => e.currentTarget.select()}
        onChange={(e) => {
          setDraft(e.target.value)
          if (e.target.validity.valid) onChange(e.target.valueAsNumber)
        }}
        onBlur={() => setDraft(null)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur()
        }}
      />
    </label>
  )
}
