'use client'

import { useEffect, useState, useRef } from 'react'
import type { ActivityLog } from '@cadence/shared/types'
import type { ILiveUpdateChange } from '@/lib/models/live-update'
import { impls } from '@/lib/impls'

export function useLiveActivities(limitCount = 5) {
  const [activities, setActivities] = useState<ActivityLog[]>([])
  const [loading, setLoading] = useState(true)
  const isInitialLoadRef = useRef(true)

  useEffect(() => {
    isInitialLoadRef.current = true

    const unsub = impls.storage
      .listenForRecentActivities(limitCount)
      .onDataChanges((changes: ILiveUpdateChange<ActivityLog>[]) => {
        if (isInitialLoadRef.current) {
          const added = changes
            .filter((c) => c.type === 'added')
            .map((c) => c.data)
            .sort((a, b) => {
              const aTime = a.timestamp && typeof (a.timestamp as any).toMillis === 'function'
                ? (a.timestamp as any).toMillis()
                : new Date(a.timestamp as any).getTime()
              const bTime = b.timestamp && typeof (b.timestamp as any).toMillis === 'function'
                ? (b.timestamp as any).toMillis()
                : new Date(b.timestamp as any).getTime()
              return bTime - aTime
            })
          setActivities(added.slice(0, limitCount))
          isInitialLoadRef.current = false
        } else {
          setActivities((prev) => {
            let updated = [...prev]
            for (const change of changes) {
              if (change.type === 'added') {
                updated = [change.data, ...updated].slice(0, limitCount)
              } else if (change.type === 'modified') {
                const idx = updated.findIndex(
                  (a) => a.workflowCardId === change.data.workflowCardId && a.timestamp === change.data.timestamp
                )
                if (idx !== -1) updated[idx] = change.data
              } else if (change.type === 'removed') {
                updated = updated.filter(
                  (a) => !(a.workflowCardId === change.data.workflowCardId && a.timestamp === change.data.timestamp)
                )
              }
            }
            return updated
          })
        }
        setLoading(false)
      })
      .listen()

    return unsub
  }, [limitCount])

  return { activities, loading }
}
