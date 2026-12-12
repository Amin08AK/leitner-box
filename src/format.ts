const formatter = new Intl.NumberFormat('fa-IR', { maximumFractionDigits: 1 })
export const fa = (value: number) => formatter.format(value)

const date = new Intl.DateTimeFormat('fa-IR', {
  day: 'numeric', month: 'long', hour: '2-digit', minute: '2-digit',
})
export const when = (timestamp: number) => date.format(timestamp)

export function duration(ms: number) {
  const seconds = Math.max(0, Math.floor(ms / 1000))
  const minutes = Math.floor(seconds / 60)
  return (minutes ? fa(minutes) + ' دقیقه و ' : '') + fa(seconds % 60) + ' ثانیه'
}
