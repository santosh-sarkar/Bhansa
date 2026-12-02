'use client'

import { useRef } from 'react'

/**
 * Defers an action triggered from a Base UI menu item until the menu has fully
 * closed.
 *
 * Opening a dialog synchronously from a menu item's `onClick` lets the menu's
 * focus restoration steal focus from the dialog (typed characters can be
 * dropped). Use `defer` inside the item's `onClick` and pass
 * `handleOpenChangeComplete` to the menu root.
 */
export function useDeferredMenuAction() {
  const pending = useRef<(() => void) | null>(null)

  const defer = (action: () => void) => {
    pending.current = action
  }

  const handleOpenChangeComplete = (open: boolean) => {
    if (open) return
    const action = pending.current
    pending.current = null
    action?.()
  }

  return { defer, handleOpenChangeComplete }
}
