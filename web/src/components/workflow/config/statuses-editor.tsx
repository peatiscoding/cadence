'use client'

import type { WorkflowStatus } from '@cadence/shared/types'
import { Badge } from '@/components/ui/badge'

interface Props {
  statuses: WorkflowStatus[]
}

export function StatusesEditor({ statuses }: Props) {
  if (statuses.length === 0) {
    return <p className="py-8 text-center text-sm text-muted-foreground">No statuses defined.</p>
  }

  return (
    <div className="space-y-3">
      {statuses.map((status) => (
        <div key={status.slug} className="rounded-lg border bg-card p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="h-4 w-4 rounded-full" style={{ backgroundColor: status.ui.color }} />
              <div>
                <h4 className="font-medium">{status.title}</h4>
                <p className="text-xs text-muted-foreground">
                  Slug: <code className="rounded bg-muted px-1">{status.slug}</code>
                </p>
              </div>
            </div>
            <div className="flex gap-1">
              {status.terminal && <Badge variant="destructive" className="text-xs">Terminal</Badge>}
            </div>
          </div>

          <div className="mt-3 space-y-2 text-sm">
            {/* Preconditions */}
            <div>
              <span className="text-xs font-medium text-muted-foreground">Transitions from:</span>
              <div className="mt-1 flex flex-wrap gap-1">
                {status.precondition.from.map((f) => (
                  <Badge key={f} variant="secondary" className="text-xs">{f}</Badge>
                ))}
              </div>
            </div>

            {status.precondition.required && status.precondition.required.length > 0 && (
              <div>
                <span className="text-xs font-medium text-muted-foreground">Required fields:</span>
                <div className="mt-1 flex flex-wrap gap-1">
                  {status.precondition.required.map((r) => (
                    <Badge key={r} variant="outline" className="text-xs">{r}</Badge>
                  ))}
                </div>
              </div>
            )}

            {status.precondition.users && status.precondition.users.length > 0 && (
              <div>
                <span className="text-xs font-medium text-muted-foreground">Allowed users:</span>
                <div className="mt-1 flex flex-wrap gap-1">
                  {status.precondition.users.map((u) => (
                    <Badge key={u} variant="outline" className="text-xs">{u}</Badge>
                  ))}
                </div>
              </div>
            )}

            {status.precondition.approvals && status.precondition.approvals.length > 0 && (
              <div>
                <span className="text-xs font-medium text-muted-foreground">Required approvals:</span>
                <div className="mt-1 flex flex-wrap gap-1">
                  {status.precondition.approvals.map((a) => (
                    <Badge key={a.key} variant="outline" className="text-xs">{a.key}</Badge>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
