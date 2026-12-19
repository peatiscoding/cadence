'use client'

import { useEffect, useState } from 'react'
import type { ActivityLog } from '@cadence/shared/types'
import { Plus, Pencil, ArrowRight, Trash2, HelpCircle, ClipboardList } from 'lucide-react'
import { UserDirectory } from '@/lib/users/directory'

interface Props {
  activities: ActivityLog[]
  loading: boolean
}

function getActionConfig(action: string) {
  switch (action) {
    case 'create': return { bg: 'bg-blue-100 dark:bg-blue-900', text: 'text-blue-600 dark:text-blue-300', Icon: Plus }
    case 'update': return { bg: 'bg-yellow-100 dark:bg-yellow-900', text: 'text-yellow-600 dark:text-yellow-300', Icon: Pencil }
    case 'transit': return { bg: 'bg-green-100 dark:bg-green-900', text: 'text-green-600 dark:text-green-300', Icon: ArrowRight }
    case 'delete': return { bg: 'bg-red-100 dark:bg-red-900', text: 'text-red-600 dark:text-red-300', Icon: Trash2 }
    default: return { bg: 'bg-gray-100 dark:bg-gray-700', text: 'text-gray-600 dark:text-gray-400', Icon: HelpCircle }
  }
}

function getActionText(activity: ActivityLog): string {
  const { action, changes, cardTitle } = activity
  const statusChange = changes.find((c) => c.key === 'status')
  switch (action) {
    case 'create': return `Created card "${cardTitle}"`
    case 'update': return `Updated card "${cardTitle}"`
    case 'transit':
      if (statusChange) return `Moved "${cardTitle}" from "${statusChange.from}" to "${statusChange.to}"`
      return `Changed status of "${cardTitle}"`
    case 'delete': return `Deleted card "${cardTitle}"`
    default: return `Modified card "${cardTitle}"`
  }
}

function formatTimeAgo(timestamp: any): string {
  let date: Date
  if (timestamp && typeof timestamp.toDate === 'function') date = timestamp.toDate()
  else if (timestamp && typeof timestamp.toMillis === 'function') date = new Date(timestamp.toMillis())
  else if (timestamp instanceof Date) date = timestamp
  else return 'Unknown time'

  const diffMs = Date.now() - date.getTime()
  const diffMins = Math.floor(diffMs / 60000)
  const diffHours = Math.floor(diffMins / 60)
  const diffDays = Math.floor(diffHours / 24)

  if (diffMins < 1) return 'Just now'
  if (diffMins < 60) return `${diffMins}m ago`
  if (diffHours < 24) return `${diffHours}h ago`
  return `${diffDays}d ago`
}

export function RecentActivities({ activities, loading }: Props) {
  const [userNames, setUserNames] = useState<Record<string, string>>({})

  useEffect(() => {
    if (activities.length > 0) {
      const uids = [...new Set(activities.map((a) => a.userId))]
      UserDirectory.batchGetDisplayNames(uids).then(setUserNames).catch(console.warn)
    }
  }, [activities])

  return (
    <div className="rounded-xl border bg-card shadow">
      <div className="border-b px-6 py-4">
        <h2 className="text-lg font-medium">Recent Activity</h2>
      </div>
      <div className="p-6">
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="flex animate-pulse items-start gap-3">
                <div className="h-8 w-8 rounded-full bg-muted" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-3/4 rounded bg-muted" />
                  <div className="h-3 w-1/4 rounded bg-muted" />
                </div>
              </div>
            ))}
          </div>
        ) : activities.length === 0 ? (
          <div className="py-8 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-muted">
              <ClipboardList className="h-6 w-6 text-muted-foreground" />
            </div>
            <h3 className="mt-4 text-sm font-medium">No recent activity</h3>
            <p className="mt-2 text-sm text-muted-foreground">Activity appears here when you work with cards.</p>
          </div>
        ) : (
          <div className="space-y-4">
            {activities.map((activity, i) => {
              const { bg, text, Icon } = getActionConfig(activity.action)
              return (
                <div key={`${activity.workflowCardId}-${i}`} className="flex items-start gap-3">
                  <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${bg}`}>
                    <Icon className={`h-4 w-4 ${text}`} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm">
                      {getActionText(activity)}
                      <span className="text-muted-foreground">
                        {' '}by {userNames[activity.userId] || activity.userId}
                      </span>
                      {activity.workflowId && (
                        <span className="text-muted-foreground"> in {activity.workflowId}</span>
                      )}
                    </p>
                    <p className="text-xs text-muted-foreground">{formatTimeAgo(activity.timestamp)}</p>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
