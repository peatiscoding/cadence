'use client'

import type { ApprovalDefinition } from '@cadence/shared/types'
import { Badge } from '@/components/ui/badge'

interface Props {
  approvals: ApprovalDefinition[]
}

export function ApprovalsEditor({ approvals }: Props) {
  if (approvals.length === 0) {
    return <p className="py-8 text-center text-sm text-muted-foreground">No approval definitions.</p>
  }

  return (
    <div className="space-y-3">
      {approvals.map((approval) => (
        <div key={approval.slug} className="rounded-lg border bg-card p-4">
          <div className="flex items-center gap-2">
            <h4 className="font-medium">{approval.title || approval.slug}</h4>
            <Badge variant="secondary" className="text-xs">{approval.slug}</Badge>
          </div>
          <div className="mt-2">
            <span className="text-xs font-medium text-muted-foreground">Allowed approvers:</span>
            <div className="mt-1 flex flex-wrap gap-1">
              {approval.allowed.map((a, i) => (
                <Badge key={i} variant="outline" className="text-xs">
                  {a.by || 'any'}
                </Badge>
              ))}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
