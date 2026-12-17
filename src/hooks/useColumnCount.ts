import { useEffect, useState } from 'react'

function readColumnCount(maxColumns: 2 | 3 | 4): number {
  if (typeof window === 'undefined') return Math.min(3, maxColumns)
  const w = window.innerWidth
  if (maxColumns === 4) {
    if (w >= 1280) return 4
    if (w >= 1024) return 3
    if (w >= 640) return 2
    return 1
  }
  if (maxColumns === 3) {
    if (w >= 1280) return 3
    if (w >= 768) return 2
    return 1
  }
  return w >= 640 ? 2 : 1
}

/**
 * Tracks responsive masonry column count so cards stay in natural left-to-right
 * reading order without CSS column clipping bugs on floating menus.
 */
export function useColumnCount(maxColumns: 2 | 3 | 4 = 3): number {
  const [columns, setColumns] = useState<number>(() => readColumnCount(maxColumns))

  useEffect(() => {
    const handleResize = () => {
      const next = readColumnCount(maxColumns)
      setColumns((prev) => (prev === next ? prev : next))
    }
    handleResize()
    window.addEventListener('resize', handleResize, { passive: true })
    return () => window.removeEventListener('resize', handleResize)
  }, [maxColumns])

  return columns
}
