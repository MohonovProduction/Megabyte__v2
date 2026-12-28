/** A departing Vue transition can stay painted, but never remain a second
 * interactive or accessible surface. Save its original state on cancellation. */
export function useLeavingPresence() {
  const previous = new WeakMap<Element, { inert: boolean; hidden: string | null; visibility: string }>()
  let departing: HTMLElement | undefined
  function enter(element: Element) {
    if (!(element instanceof HTMLElement)) return
    const saved = previous.get(element)
    if (saved) {
      element.inert = saved.inert
      if (saved.hidden === null) element.removeAttribute('aria-hidden')
      else element.setAttribute('aria-hidden', saved.hidden)
      element.style.visibility = saved.visibility
      previous.delete(element)
    }
    if (departing === element) departing = undefined
  }
  function leave(element: Element) {
    if (!(element instanceof HTMLElement)) return
    if (departing && departing !== element) departing.style.visibility = 'hidden'
    if (!previous.has(element)) previous.set(element, {
      inert: element.inert, hidden: element.getAttribute('aria-hidden'), visibility: element.style.visibility,
    })
    element.inert = true
    element.setAttribute('aria-hidden','true')
    departing = element
  }
  function done(element: Element) {
    if (departing === element) departing = undefined
    // Keyed and v-if surfaces are removed by Vue. A cancelled transition uses enter().
    previous.delete(element)
  }
  return { enter, leave, done }
}
