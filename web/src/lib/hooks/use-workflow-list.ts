'use client'

import { useEffect, useState } from 'react'
import type { WorkflowConfiguration } from '@cadence/shared/types'
import { useAuth } from '@/components/layout/auth-provider'
import { impls } from '@/lib/impls'

export function useWorkflowList() {
  const { user } = useAuth()
  const [workflows, setWorkflows] = useState<Array<WorkflowConfiguration & { workflowId: string }>>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [isDynamic, setIsDynamic] = useState(false)

  useEffect(() => {
    if (!user) {
      setWorkflows([])
      setLoading(false)
      return
    }
    let cancelled = false
    async function load() {
      try {
        setLoading(true)
        const result = await impls.configurationStore.listWorkflows()
        if (!cancelled) {
          setWorkflows(result.workflows)
          setIsDynamic(impls.configurationStore.isSupportDynamicWorkflows())
          setLoading(false)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load workflows')
          setLoading(false)
        }
      }
    }
    load()
    return () => { cancelled = true }
  }, [user])

  return { workflows, loading, error, isDynamic }
}
