import { useState } from 'react'
import { useI18n } from '@/i18n/I18n'
import { btn } from './bits'

export default function NumberField({
  label,
  hint,
  id,
  value,
  onChange,
  min = 0,
  max = 1000000,
}: {
  label: string
  hint?: string
  id: string
  value: number
  onChange: (x: number) => void
  min?: number
  max?: number
}) {
  const [draft, setDraft] = useState<string | null>(null)
  const { lang, locale } = useI18n()
  const invalid = draft !== null && (!draft || Number(draft) < min || Number(draft) > max)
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
        aria-invalid={invalid}
        aria-describedby={invalid ? id + '-error' : hint ? id + '-help' : undefined}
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
      {hint && (
        <span id={id + '-help'} className="field-help">
          {hint}
        </span>
      )}
      {invalid && (
        <span id={id + '-error'} className="number-error" role="status">
          {lang === 'ar' ? 'أدخل قيمة بين ' : 'Enter a value between '}
          {min.toLocaleString(locale)}
          {lang === 'ar' ? ' و' : ' and '}
          {max.toLocaleString(locale)}.{lang === 'ar' ? ' لا يزال الحساب يستخدم ' : ' Still using '}
          {value.toLocaleString(locale)}.
        </span>
      )}
    </label>
  )
}
