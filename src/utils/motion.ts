export function milliseconds(token: string) {
  const value = Number.parseFloat(token)
  return token.trim().endsWith('ms') ? value : value * 1000
}

// Measure natural height only after the previous height constraint is removed.
const resizing = new WeakMap<HTMLElement, Animation>()

export function animateHeight(host: HTMLElement, from: number, token: '--motion-list' | '--motion-panel') {
  resizing.get(host)?.cancel()
  resizing.delete(host)
  if (!host.isConnected || !host.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return
  const to = host.getBoundingClientRect().height
  if (Math.abs(to - from) < 1) return
  const style = getComputedStyle(host)
  const duration = milliseconds(style.getPropertyValue(token))
  if (!duration) return
  const animation = host.animate(
    [{ height: from + 'px', overflow: 'clip' }, { height: to + 'px', overflow: 'clip' }],
    { duration, easing: style.getPropertyValue('--motion-easing').trim() },
  )
  resizing.set(host, animation)
  animation.onfinish = () => {
    if (resizing.get(host) === animation) resizing.delete(host)
  }
}
