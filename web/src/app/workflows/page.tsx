'use client'

import { useRouter } from 'next/navigation'
import { useAuth } from '@/components/layout/auth-provider'
import { useWorkflowList } from '@/lib/hooks/use-workflow-list'
import { WorkflowListItem } from '@/components/workflow/workflow-list-item'
import { Loader2, AlertCircle, ClipboardList, Plus } from 'lucide-react'

export default function WorkflowsPage() {
  const router = useRouter()
  const { user } = useAuth()
  const { workflows, loading, error, isDynamic } = useWorkflowList()

  function navigateToWorkflow(workflowId: string) {
    router.push(`/workflows/board?workflowId=${workflowId}`)
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold">Workflows</h1>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader2 className="mr-3 h-6 w-6 animate-spin" />
          <span className="text-muted-foreground">Loading workflows...</span>
        </div>
      ) : error ? (
        <div className="rounded-lg border border-destructive/50 bg-destructive/10 p-4">
          <div className="flex">
            <AlertCircle className="h-5 w-5 shrink-0 text-destructive" />
            <div className="ml-3">
              <h3 className="text-sm font-medium text-destructive">Error loading workflows</h3>
              <p className="mt-1 text-sm text-destructive/80">{error}</p>
            </div>
          </div>
        </div>
      ) : workflows.length === 0 ? (
        <div className="py-12 text-center">
          <ClipboardList className="mx-auto h-12 w-12 text-muted-foreground" />
          <h3 className="mt-2 text-sm font-medium">No workflows defined</h3>
          {isDynamic ? (
            <p className="mt-1 text-sm text-muted-foreground">Get started by creating your first workflow.</p>
          ) : (
            <p className="mt-1 text-sm text-muted-foreground">No accessible workflows. Check with your admin.</p>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {isDynamic && (
            <div
              className="group cursor-pointer overflow-hidden rounded-xl border-2 border-dashed bg-card shadow transition-all hover:border-primary/40 hover:shadow-lg"
              role="button"
              tabIndex={0}
              aria-label="Create new workflow"
            >
              <div className="flex h-full min-h-[200px] flex-col items-center justify-center p-6">
                <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-lg bg-primary/10 transition-colors group-hover:bg-primary/20">
                  <Plus className="h-6 w-6 text-primary" />
                </div>
                <h3 className="mb-2 text-lg font-medium">Create New Workflow</h3>
                <p className="text-center text-sm text-muted-foreground">Set up a new workflow configuration</p>
              </div>
            </div>
          )}

          {workflows.map((workflow) => (
            <WorkflowListItem key={workflow.workflowId} workflow={workflow} onNavigate={navigateToWorkflow} />
          ))}
        </div>
      )}
    </div>
  )
}
