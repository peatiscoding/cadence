'use client'

import { Suspense, useEffect, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import type { WorkflowConfiguration } from '@cadence/shared/types'
import { useAuth } from '@/components/layout/auth-provider'
import { useWorkflowEngine } from '@/lib/hooks/use-workflow-engine'
import { WorkflowFlowDiagram } from '@/components/workflow/config/workflow-flow-diagram'
import { FieldsEditor } from '@/components/workflow/config/fields-editor'
import { StatusesEditor } from '@/components/workflow/config/statuses-editor'
import { TypesEditor } from '@/components/workflow/config/types-editor'
import { ApprovalsEditor } from '@/components/workflow/config/approvals-editor'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { Button } from '@/components/ui/button'
import { Loader2, AlertCircle, ArrowLeft } from 'lucide-react'
import Link from 'next/link'

export default function ConfigurePage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center py-12">
        <Loader2 className="mr-3 h-5 w-5 animate-spin" />
        <span className="text-muted-foreground">Loading...</span>
      </div>
    }>
      <ConfigureContent />
    </Suspense>
  )
}

function ConfigureContent() {
  const searchParams = useSearchParams()
  const workflowId = searchParams.get('workflowId')

  if (!workflowId) {
    return (
      <div className="mx-3 mt-4 rounded-lg border border-destructive/50 bg-destructive/10 p-4">
        <div className="flex items-center gap-2">
          <AlertCircle className="h-5 w-5 text-destructive" />
          <p className="font-medium text-destructive">Missing workflowId parameter</p>
        </div>
        <Link href="/workflows" className="mt-2 inline-block text-sm underline">
          Back to workflows
        </Link>
      </div>
    )
  }

  return <ConfigureWorkflow workflowId={workflowId} />
}

function ConfigureWorkflow({ workflowId }: { workflowId: string }) {
  const { user } = useAuth()
  const engine = useWorkflowEngine(workflowId)
  const [config, setConfig] = useState<WorkflowConfiguration | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!user) return
    let cancelled = false
    async function load() {
      try {
        setLoading(true)
        const cfg = await engine.configuration
        if (!cancelled) {
          setConfig(cfg)
          setLoading(false)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load configuration')
          setLoading(false)
        }
      }
    }
    load()
    return () => { cancelled = true }
  }, [engine, user])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="mr-3 h-5 w-5 animate-spin" />
        <span className="text-muted-foreground">Loading configuration...</span>
      </div>
    )
  }

  if (error) {
    return (
      <div className="mx-3 mt-4 rounded-lg border border-destructive/50 bg-destructive/10 p-4">
        <div className="flex items-center gap-2">
          <AlertCircle className="h-5 w-5 text-destructive" />
          <p className="font-medium text-destructive">Error: {error}</p>
        </div>
      </div>
    )
  }

  if (!config) return null

  return (
    <div className="p-6">
      <div className="mb-6 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href={`/workflows/board?workflowId=${workflowId}`}>
            <Button variant="ghost" size="sm">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Board
            </Button>
          </Link>
          <div>
            <h1 className="text-2xl font-bold">{config.name}</h1>
            <p className="text-sm text-muted-foreground">Workflow Configuration</p>
          </div>
        </div>
      </div>

      <Tabs defaultValue="flow" className="w-full">
        <TabsList className="mb-4">
          <TabsTrigger value="flow">Flow</TabsTrigger>
          <TabsTrigger value="fields">Fields ({config.fields.length})</TabsTrigger>
          <TabsTrigger value="statuses">Statuses ({config.statuses.length})</TabsTrigger>
          <TabsTrigger value="types">Types ({config.types.length})</TabsTrigger>
          <TabsTrigger value="approvals">Approvals ({config.approvals?.length ?? 0})</TabsTrigger>
        </TabsList>

        <TabsContent value="flow">
          <WorkflowFlowDiagram config={config} />
        </TabsContent>

        <TabsContent value="fields">
          <FieldsEditor fields={config.fields} />
        </TabsContent>

        <TabsContent value="statuses">
          <StatusesEditor statuses={config.statuses} />
        </TabsContent>

        <TabsContent value="types">
          <TypesEditor types={config.types} />
        </TabsContent>

        <TabsContent value="approvals">
          <ApprovalsEditor approvals={config.approvals ?? []} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
