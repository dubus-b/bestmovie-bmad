export const MIN_SLIDER = 5

/** Borne basse du curseur « arrêter après N duels » : 5, ou le maximum s'il est plus petit. */
export function minBudget(max: number): number {
  return Math.min(MIN_SLIDER, max)
}

export function moveFilm(order: number[], from: number, to: number): number[] {
  if (from === to || from < 0 || to < 0 || from >= order.length || to >= order.length) return order
  const next = order.slice()
  const [item] = next.splice(from, 1)
  next.splice(to, 0, item)
  return next
}
