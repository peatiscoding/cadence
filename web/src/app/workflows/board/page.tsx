'use client'

import { useSearchParams } from 'next/navigation'
import { Suspense, useEffect, useState, useCallback, useMemo } from 'react'
import type { WorkflowConfiguration, IWorkflowCardEntry } from '@cadence/shared/types'
import { useAuth } from '@/components/layout/auth-provider'
import { useWorkflowEngine } from '@/lib/hooks/use-workflow-engine'
import { useLiveCards } from '@/lib/hooks/use-live-cards'
import { WorkflowCard } from '@/components/workflow/workflow-card'
import { WorkflowCardForm } from '@/components/workflow/workflow-card-form'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Loader2, AlertCircle, Settings } from 'lucide-react'
import Link from 'next/link'
import { cn } from '@/lib/utils'

export default function WorkflowBoardPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center py-12">
        <Loader2 className="mr-3 h-5 w-5 animate-spin" />
        <span className="text-muted-foreground">Loading...</span>
      </div>
    }>
      <WorkflowBoardContent />
    </Suspense>
  )
}

function WorkflowBoardContent() {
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

  return <WorkflowBoard workflowId={workflowId} />
}

function WorkflowBoard({ workflowId }: { workflowId: string }) {
  const { user } = useAuth()
  const engine = useWorkflowEngine(workflowId)
  const { cards } = useLiveCards(engine, workflowId)

  const [workflow, setWorkflow] = useState<WorkflowConfiguration | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  // Modal state
  const [showCardForm, setShowCardForm] = useState(false)
  const [editingCard, setEditingCard] = useState<IWorkflowCardEntry | null>(null)
  const [cardFormTargetStatus, setCardFormTargetStatus] = useState<string | undefined>()
  const [cardFormSubmitting, setCardFormSubmitting] = useState(false)
  const [errorModal, setErrorModal] = useState<{ title: string; message: string } | null>(null)

  // Drag state
  const [draggedCard, setDraggedCard] = useState<IWorkflowCardEntry | null>(null)
  const [draggedOverStatus, setDraggedOverStatus] = useState<string | null>(null)
  const [validDropZones, setValidDropZones] = useState<Set<string>>(new Set())

  const nouns = useMemo(() => workflow?.nouns || { singular: 'Item', plural: 'Items' }, [workflow])
  const cardsByStatus = useMemo(() => {
    const grouped: Record<string, IWorkflowCardEntry[]> = {}
    for (const card of cards) {
      if (!grouped[card.status]) grouped[card.status] = []
      grouped[card.status].push(card)
    }
    return grouped
  }, [cards])

  // Load workflow config
  useEffect(() => {
    if (!user) return
    let cancelled = false
    async function load() {
      try {
        setLoading(true)
        const config = await engine.configuration
        if (!cancelled) {
          setWorkflow(config)
          setLoading(false)
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load workflow')
          setLoading(false)
        }
      }
    }
    load()
    return () => { cancelled = true }
  }, [engine, user])

  // Keyboard shortcuts
  useEffect(() => {
    function handleKeydown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        if (errorModal) setErrorModal(null)
        else if (showCardForm) closeCardForm()
        return
      }
      if (showCardForm || errorModal) return
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.key === 'n' || e.key === 'N') {
        e.preventDefault()
        openNewCard()
      }
    }
    window.addEventListener('keydown', handleKeydown)
    return () => window.removeEventListener('keydown', handleKeydown)
  }, [showCardForm, errorModal])

  function openNewCard() {
    setEditingCard(null)
    setCardFormTargetStatus(undefined)
    setShowCardForm(true)
  }

  function openEditCard(card: IWorkflowCardEntry, targetStatus?: string) {
    setEditingCard(card)
    setCardFormTargetStatus(targetStatus)
    setShowCardForm(true)
  }

  function closeCardForm() {
    setShowCardForm(false)
    setCardFormSubmitting(false)
    setEditingCard(null)
    setCardFormTargetStatus(undefined)
  }

  const handleCardSubmit = useCallback(async (data: any) => {
    if (!workflow) return
    try {
      setCardFormSubmitting(true)
      if (editingCard) {
        const payload = { ...data }
        delete payload.workflowCardId
        delete payload.workflowId
        delete payload.createdAt
        delete payload.createdBy
        if (cardFormTargetStatus) {
          await engine.attemptToTransitCard(editingCard.workflowCardId, cardFormTargetStatus, payload)
        } else {
          await engine.updateCardDetail(editingCard.workflowCardId, payload)
        }
      } else {
        await engine.makeNewCard(data)
      }
      closeCardForm()
    } catch (err) {
      setErrorModal({
        title: editingCard ? `Failed to Update ${nouns.singular}` : `Failed to Create ${nouns.singular}`,
        message: err instanceof Error ? err.message : 'An unexpected error occurred'
      })
    } finally {
      setCardFormSubmitting(false)
    }
  }, [workflow, editingCard, cardFormTargetStatus, engine, nouns])

  // Drag handlers
  const handleDragStart = useCallback(async (e: React.DragEvent, card: IWorkflowCardEntry) => {
    setDraggedCard(card)
    e.dataTransfer.effectAllowed = 'move'
    e.dataTransfer.setData('text/plain', card.workflowCardId)
    try {
      const next = await engine.getNextStatuses(card.status)
      setValidDropZones(new Set(next.map((s) => s.slug)))
    } catch { setValidDropZones(new Set()) }
  }, [engine])

  const handleDragEnd = useCallback(() => {
    setDraggedCard(null)
    setDraggedOverStatus(null)
    setValidDropZones(new Set())
  }, [])

  const handleDragOver = useCallback((e: React.DragEvent, slug: string) => {
    if (!draggedCard || !validDropZones.has(slug)) return
    e.preventDefault()
    e.dataTransfer.dropEffect = 'move'
    setDraggedOverStatus(slug)
  }, [draggedCard, validDropZones])

  const handleDragLeave = useCallback((e: React.DragEvent, slug: string) => {
    const rect = (e.currentTarget as HTMLElement).getBoundingClientRect()
    if (e.clientX < rect.left || e.clientX > rect.right || e.clientY < rect.top || e.clientY > rect.bottom) {
      setDraggedOverStatus((prev) => prev === slug ? null : prev)
    }
  }, [])

  const handleDrop = useCallback((e: React.DragEvent, targetSlug: string) => {
    e.preventDefault()
    if (!draggedCard || !validDropZones.has(targetSlug)) return
    const dropped = draggedCard
    handleDragEnd()
    openEditCard(dropped, targetSlug)
  }, [draggedCard, validDropZones, handleDragEnd])

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="mr-3 h-5 w-5 animate-spin" />
        <span className="text-muted-foreground">Loading workflow...</span>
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

  if (!workflow) return null

  function renderColumn(slug: string, title: string, color: string, terminal: boolean) {
    const isValidDrop = validDropZones.has(slug)
    const isOver = draggedOverStatus === slug && isValidDrop
    const colCards = cardsByStatus[slug] || []

    return (
      <div
        key={slug}
        className={cn('flex w-[360px] shrink-0 flex-col', draggedCard && !isValidDrop && 'opacity-50')}
      >
        <div className="mb-2 flex items-center gap-2">
          <div className="h-3 w-3 rounded-full" style={{ backgroundColor: color }} />
          <h2 className="text-lg font-semibold">{title}</h2>
          <span className="text-sm text-muted-foreground">({colCards.length})</span>
          {draggedCard && isValidDrop && (
            <div className="ml-2 flex items-center gap-1">
              <div className="h-2 w-2 animate-pulse rounded-full bg-green-400" />
              <span className="text-xs text-green-600 dark:text-green-400">Drop here</span>
            </div>
          )}
        </div>

        <div
          className={cn(
            'flex flex-1 flex-col overflow-y-auto rounded-lg p-4 shadow-sm transition-all duration-200',
            slug === 'draft'
              ? 'border-2 border-dashed bg-muted/50'
              : terminal
                ? 'border-2 bg-muted/30'
                : 'border bg-muted/30',
            isOver && 'border-4 border-solid border-primary bg-primary/5 shadow-lg'
          )}
          style={terminal && !isOver ? { borderColor: color } : undefined}
          onDragOver={(e) => handleDragOver(e, slug)}
          onDragLeave={(e) => handleDragLeave(e, slug)}
          onDrop={(e) => handleDrop(e, slug)}
        >
          {colCards.map((card) => (
            <WorkflowCard
              key={card.workflowCardId}
              card={card}
              isDragged={draggedCard?.workflowCardId === card.workflowCardId}
              onCardClick={openEditCard}
              onDragStart={handleDragStart}
              onDragEnd={handleDragEnd}
            />
          ))}
          {colCards.length === 0 && (
            <p className="py-8 text-center text-sm text-muted-foreground">
              {slug === 'draft' ? `No draft ${nouns.plural}` : `No ${nouns.plural} in this status`}
            </p>
          )}
          {slug === 'draft' && (
            <Button variant="outline" className="mt-2 border-2 border-dashed" onClick={openNewCard}>
              + Add new {nouns.singular}
              <kbd className="ml-2 rounded bg-muted px-1.5 py-0.5 text-xs font-mono">N</kbd>
            </Button>
          )}
        </div>
      </div>
    )
  }

  return (
    <div className="flex h-screen flex-col pt-4">
      <div className="mb-4 flex items-center justify-between px-6">
        <div>
          <h1 className="text-3xl font-bold">{workflow.name}</h1>
          <p className="mt-1 text-muted-foreground">
            {workflow.description || `Track and manage your ${nouns.plural} through different stages`}
          </p>
        </div>
        <Link href={`/workflows/configure?workflowId=${workflowId}`}>
          <Button variant="outline" size="sm">
            <Settings className="mr-2 h-4 w-4" />
            Configure
          </Button>
        </Link>
      </div>

      <div className="flex flex-1 gap-6 overflow-x-auto px-6 pb-4">
        {renderColumn('draft', 'Draft', '#9CA3AF', false)}
        {workflow.statuses.map((status) =>
          renderColumn(status.slug, status.title, status.ui.color, status.terminal)
        )}
      </div>

      {showCardForm && workflow && (
        <WorkflowCardForm
          open={showCardForm}
          onOpenChange={(open) => !open && closeCardForm()}
          config={workflow}
          engine={engine}
          editingCard={editingCard}
          targetStatus={cardFormTargetStatus}
          onSubmit={handleCardSubmit}
          isSubmitting={cardFormSubmitting}
        />
      )}

      <Dialog open={!!errorModal} onOpenChange={() => setErrorModal(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{errorModal?.title}</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground">{errorModal?.message}</p>
          <DialogFooter>
            <Button variant="outline" onClick={() => setErrorModal(null)}>OK</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
