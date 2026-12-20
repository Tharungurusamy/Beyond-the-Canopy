import { useEffect, useRef } from "react"

/** Room for the action bar, plus a gap. */
const BOTTOM = 104

/** Brings a card into view each time its evidence chip is clicked. `pulse` counts the clicks. */
export function usePulse<T extends HTMLElement>(pulse: number) {
  const ref = useRef<T>(null)
  useEffect(() => {
    const card = ref.current
    const columns = card?.closest("[data-columns]")
    if (pulse === 0 || !card || !columns) return
    const { top, bottom } = card.getBoundingClientRect()
    const header = document.querySelector("header")!.offsetHeight + 16
    if (top >= header && bottom <= innerHeight - BOTTOM) return
    // scrollIntoView misjudges a sticky column, so aim for where the card sits when nothing is stuck.
    const column = columns.firstElementChild!.getBoundingClientRect().top
    window.scrollTo({ top: scrollY + columns.getBoundingClientRect().top + (top - column) - header })
  }, [pulse])
  return ref
}
