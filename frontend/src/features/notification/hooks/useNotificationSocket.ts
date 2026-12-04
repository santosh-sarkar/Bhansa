'use client'

import { useEffect, useCallback } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { onNotification, onNotificationRead, onNotificationReadAll } from '@/lib/socket'

export function useNotificationSocket(enabled = true) {
  const queryClient = useQueryClient()

  const invalidateNotifications = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ['notifications'] })
    queryClient.invalidateQueries({ queryKey: ['notifications', 'unread-count'] })
  }, [queryClient])

  useEffect(() => {
    if (!enabled) return

    // Use the new socket event helpers with automatic cleanup
    const cleanupNew = onNotification((data) => {
      console.log('New notification:', data)
      invalidateNotifications()
    })

    const cleanupRead = onNotificationRead((data) => {
      console.log('Notification read:', data)
      invalidateNotifications()
    })

    const cleanupReadAll = onNotificationReadAll((data) => {
      console.log('All notifications read:', data)
      invalidateNotifications()
    })

    return () => {
      cleanupNew()
      cleanupRead()
      cleanupReadAll()
    }
  }, [enabled, invalidateNotifications])
}