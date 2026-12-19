'use client'

import { useEffect, useState } from 'react'
import { impls } from '@/lib/impls'
import {
  type WorkflowStatistics,
  computeWorkflowStatisticsFromStats
} from '@cadence/shared/statistics'

export function useWorkflowStats() {
  const [stats, setStats] = useState<WorkflowStatistics[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        setLoading(true)
        setError(null)
        const { workflows } = await impls.configurationStore.listWorkflows()
        const allStatsPerWorkflow = await impls.storage.getAllWorkflowStats(
          workflows.map((w) => w.workflowId)
        )
        if (!cancelled) {
          setStats(
            workflows.map((wf) =>
              computeWorkflowStatisticsFromStats(wf, allStatsPerWorkflow[wf.workflowId])
            )
          )
          setLoading(false)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load statistics')
          setLoading(false)
        }
      }
    }
    load()
    return () => { cancelled = true }
  }, [])

  return { stats, loading, error }
}
