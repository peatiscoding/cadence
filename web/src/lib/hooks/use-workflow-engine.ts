'use client'

import { useMemo } from 'react'
import { impls } from '@/lib/impls'
import type { IWorkflowCardEngine } from '@/lib/workflow/interface'

export function useWorkflowEngine(workflowId: string): IWorkflowCardEngine {
  return useMemo(() => impls.workflowEngineFactory.getWorkflowEngine(workflowId), [workflowId])
}
