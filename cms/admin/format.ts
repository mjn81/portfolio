/** "2h", "Yesterday", "Mon", "3 Dec": how the lists show when something arrived. */
export function ago(value: string | Date | null | undefined, now = Date.now()) {
  if (!value) return ''
  const date = new Date(value)
  const minutes = Math.floor((now - date.getTime()) / 60_000)
  if (minutes < 1) return 'Now'
  if (minutes < 60) return `${minutes}m`
  if (minutes < 24 * 60) return `${Math.floor(minutes / 60)}h`
  if (minutes < 48 * 60) return 'Yesterday'
  if (minutes < 7 * 24 * 60) return date.toLocaleDateString('en-GB', { weekday: 'short' })
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })
}

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0]!.toUpperCase())
    .join('')
