import { useEffect, useState } from 'react'

/**
 * Shows the first `step` items of a long list and `step` more on each
 * showMore(). Goes back to the first step when `resetKey` changes (tab switch).
 */
export function useShowMore<T>(list: T[], step = 20, resetKey?: unknown) {
  const [count, setCount] = useState(step)
  useEffect(() => setCount(step), [resetKey, step])
  return {
    visible: list.length > count ? list.slice(0, count) : list,
    hasMore: list.length > count,
    showMore: () => setCount((c) => c + step),
  }
}
