export function focusPlan(id: 'setup' | 'balance' | 'options') {
  const target = document.getElementById(id)
  target?.focus({ preventScroll: true })
  target?.scrollIntoView({ block: 'start' })
}
