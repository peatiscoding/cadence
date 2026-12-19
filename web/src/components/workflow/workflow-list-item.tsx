'use client'

import type { WorkflowConfiguration } from '@cadence/shared/types'
import { ChevronRight, GitBranch } from 'lucide-react'

interface Props {
  workflow: WorkflowConfiguration & { workflowId: string }
  onNavigate: (workflowId: string) => void
}

export function WorkflowListItem({ workflow, onNavigate }: Props) {
  return (
    <div
      className="relative cursor-pointer overflow-hidden rounded-xl border bg-card shadow transition-all duration-200 hover:-translate-y-1 hover:border-primary/40 hover:shadow-lg"
      onClick={() => onNavigate(workflow.workflowId)}
      role="button"
      tabIndex={0}
      aria-label={`Open workflow: ${workflow.name}`}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onNavigate(workflow.workflowId)
        }
      }}
    >
      <div className="p-6 pb-14">
        <div className="flex items-center">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary/10">
            <GitBranch className="h-5 w-5 text-primary" />
          </div>
          <div className="ml-5 min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-muted-foreground">Workflow</p>
            <p className="text-lg font-medium">{workflow.name}</p>
          </div>
        </div>

        {workflow.description && (
          <p className="mt-4 line-clamp-2 text-sm text-muted-foreground">{workflow.description}</p>
        )}

        <div className="mt-4 grid grid-cols-3 gap-4">
          <div className="text-center">
            <div className="text-lg font-medium">{workflow.statuses.length}</div>
            <div className="text-xs text-muted-foreground">Statuses</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-medium">{workflow.fields.length}</div>
            <div className="text-xs text-muted-foreground">Fields</div>
          </div>
          <div className="text-center">
            <div className="text-lg font-medium">{workflow.statuses.filter((s) => s.terminal).length}</div>
            <div className="text-xs text-muted-foreground">Terminal</div>
          </div>
        </div>

        {workflow.statuses.length > 0 && (
          <div className="mt-4">
            <div className="mb-2 text-xs text-muted-foreground">Status Flow</div>
            <div className="flex items-center gap-1 overflow-x-auto">
              {workflow.statuses.slice(0, 4).map((status, i) => (
                <div key={status.slug} className="flex shrink-0 items-center gap-1">
                  <div
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: status.ui.color }}
                    title={status.title}
                  />
                  {i < Math.min(workflow.statuses.length, 4) - 1 && (
                    <div className="h-px w-2 bg-border" />
                  )}
                </div>
              ))}
              {workflow.statuses.length > 4 && (
                <span className="ml-1 text-xs text-muted-foreground">+{workflow.statuses.length - 4}</span>
              )}
            </div>
          </div>
        )}
      </div>

      <div className="absolute inset-x-0 bottom-0 rounded-b-xl border-t bg-muted/50 px-6 py-3">
        <div className="flex items-center justify-between">
          <span className="text-xs text-muted-foreground">ID: {workflow.workflowId}</span>
          <ChevronRight className="h-4 w-4 text-muted-foreground" />
        </div>
      </div>
    </div>
  )
}
