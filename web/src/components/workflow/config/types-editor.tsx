'use client'

import type { WorkflowType } from '@cadence/shared/types'

interface Props {
  types: WorkflowType[]
}

export function TypesEditor({ types }: Props) {
  if (types.length === 0) {
    return <p className="py-8 text-center text-sm text-muted-foreground">No types defined.</p>
  }

  return (
    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
      {types.map((type) => (
        <div key={type.slug} className="rounded-lg border bg-card p-4">
          <div className="flex items-center gap-3">
            <div
              className="h-6 w-6 rounded"
              style={{ backgroundColor: type.ui.color }}
            />
            <div>
              <h4 className="font-medium">{type.title}</h4>
              <p className="text-xs text-muted-foreground">{type.slug}</p>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
