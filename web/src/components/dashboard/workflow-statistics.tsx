'use client'

import type { WorkflowStatistics, StatusStatistics } from '@cadence/shared/statistics'
import { supportedWorkflows } from '@cadence/shared/defined'
import { formatAmount, formatElapsedTime, formatCardCount } from '@/lib/utils/format'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Loader2 } from 'lucide-react'

interface Props {
  stats: WorkflowStatistics[]
  loading: boolean
  error: string | null
}

function getStatusColor(statusSlug: string, workflow: WorkflowStatistics): string {
  const config = supportedWorkflows.find((w) => w.workflowId === workflow.workflowId)
  if (!config) return '#6B7280'
  return config.statuses.find((s) => s.slug === statusSlug)?.ui?.color || '#6B7280'
}

function isTerminalStatus(statusId: string, workflowId: string): boolean {
  const config = supportedWorkflows.find((w) => w.workflowId === workflowId)
  return config?.statuses.find((s) => s.slug === statusId)?.terminal || false
}

export function WorkflowStatisticsPanel({ stats, loading, error }: Props) {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold">Workflow Statistics</h2>
        {loading && <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />}
      </div>

      {error ? (
        <div className="rounded-md bg-destructive/10 p-4 text-sm text-destructive">{error}</div>
      ) : loading ? (
        <div className="flex items-center justify-center py-16">
          <Loader2 className="mr-3 h-6 w-6 animate-spin" />
          <span className="text-muted-foreground">Loading workflow statistics...</span>
        </div>
      ) : stats.length === 0 ? (
        <div className="py-16 text-center text-muted-foreground">No workflow statistics available</div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          {stats.map((workflow) => (
            <Card key={workflow.workflowId}>
              <CardHeader className="pb-3">
                <CardTitle>{workflow.workflowName}</CardTitle>
                <p className="text-sm text-muted-foreground">
                  {formatCardCount(workflow.active.currentCardCount, workflow.nouns, 'active')} worth{' '}
                  <strong>{formatAmount(workflow.active.currentTotalValue)}</strong>
                </p>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {workflow.statusStats.map((status: StatusStatistics) => (
                    <div key={status.statusId} className="flex items-center gap-4 py-1">
                      <div className="min-w-0 flex-1">
                        <p className="flex items-center gap-2 text-sm font-medium">
                          <span
                            className="inline-block h-2.5 w-2.5 rounded-full"
                            style={{ backgroundColor: getStatusColor(status.statusId, workflow) }}
                          />
                          {status.statusName}
                        </p>
                        <p className="text-sm text-muted-foreground">
                          {formatCardCount(status.currentCardCount, workflow.nouns)}
                        </p>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-semibold">
                          {status.currentCardCount > 0 ? formatAmount(status.currentTotalValue) : '-'}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          {isTerminalStatus(status.statusId, workflow.workflowId)
                            ? `Total: ${formatElapsedTime(status.currentAverageElapsedTime)}`
                            : status.currentCardCount > 0
                              ? `Avg: ${formatElapsedTime(status.currentAverageElapsedTime)}`
                              : ''}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  )
}
