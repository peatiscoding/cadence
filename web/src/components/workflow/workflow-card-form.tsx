'use client'

import { useEffect, useState, useCallback } from 'react'
import type { IWorkflowCardEntry, WorkflowConfiguration, WorkflowStatus } from '@cadence/shared/types'
import type { IWorkflowCardEngine } from '@/lib/workflow/interface'
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Loader2 } from 'lucide-react'

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  config: WorkflowConfiguration
  engine: IWorkflowCardEngine
  editingCard: IWorkflowCardEntry | null
  targetStatus?: string
  onSubmit: (data: any) => Promise<void>
  isSubmitting: boolean
}

export function WorkflowCardForm({
  open, onOpenChange, config, engine,
  editingCard, targetStatus, onSubmit, isSubmitting
}: Props) {
  const isEditing = !!editingCard
  const isTransition = !!targetStatus
  const nouns = config.nouns || { singular: 'Item', plural: 'Items' }

  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [value, setValue] = useState(0)
  const [type, setType] = useState('')
  const [owner, setOwner] = useState('')
  const [fieldData, setFieldData] = useState<Record<string, any>>({})
  const [nextStatuses, setNextStatuses] = useState<WorkflowStatus[]>([])
  const [selectedTransitStatus, setSelectedTransitStatus] = useState<string>(targetStatus ?? '')
  const [errors, setErrors] = useState<Record<string, string>>({})

  // Initialize form
  useEffect(() => {
    if (open) {
      if (editingCard) {
        setTitle(editingCard.title)
        setDescription(editingCard.description ?? '')
        setValue(editingCard.value)
        setType(editingCard.type)
        setOwner(editingCard.owner)
        setFieldData({ ...editingCard.fieldData })
      } else {
        setTitle('')
        setDescription('')
        setValue(0)
        setType(config.types?.[0]?.slug || '')
        setOwner('')
        // Apply initial values
        if (config.initialValues) {
          const iv = config.initialValues as Record<string, any>
          if (iv.type) setType(iv.type)
          if (iv.owner) setOwner(iv.owner)
          if (iv.value) setValue(iv.value)
        }
        setFieldData({})
      }
      setSelectedTransitStatus(targetStatus ?? '')
      setErrors({})
    }
  }, [open, editingCard, config, targetStatus])

  // Load next statuses for editing
  useEffect(() => {
    if (open && editingCard) {
      engine.getNextStatuses(editingCard.status).then(setNextStatuses).catch(console.error)
    }
  }, [open, editingCard, engine])

  const handleFieldChange = useCallback((slug: string, val: any) => {
    setFieldData((prev) => ({ ...prev, [slug]: val }))
  }, [])

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setErrors({})

    const data: any = { title, description, value, type, owner, fieldData }

    try {
      // Validate with engine schema
      const status = isTransition ? (selectedTransitStatus || targetStatus) : (editingCard?.status || 'draft')
      const schema = await engine.getCardSchema(status)
      schema.parse(data)
    } catch (err: any) {
      if (err.errors) {
        const fieldErrors: Record<string, string> = {}
        for (const e of err.errors) {
          const path = e.path.join('.')
          fieldErrors[path] = e.message
        }
        setErrors(fieldErrors)
        return
      }
    }

    await onSubmit(data)
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto">
        <DialogHeader>
          <DialogTitle>
            {isTransition
              ? `Transition ${nouns.singular}`
              : isEditing
                ? `Edit ${nouns.singular}`
                : `New ${nouns.singular}`}
          </DialogTitle>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Type */}
          {config.types.length > 1 && (
            <div className="space-y-2">
              <Label>Type</Label>
              <Select value={type} onValueChange={setType}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {config.types.map((t) => (
                    <SelectItem key={t.slug} value={t.slug}>{t.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {/* Title */}
          <div className="space-y-2">
            <Label>Title</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} autoFocus placeholder={`${nouns.singular} title`} />
            {errors.title && <p className="text-xs text-destructive">{errors.title}</p>}
          </div>

          {/* Description */}
          <div className="space-y-2">
            <Label>Description</Label>
            <Textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} />
          </div>

          {/* Value + Owner */}
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label>Value</Label>
              <Input type="number" value={value} onChange={(e) => setValue(Number(e.target.value))} />
            </div>
            <div className="space-y-2">
              <Label>Owner</Label>
              <Input value={owner} onChange={(e) => setOwner(e.target.value)} />
            </div>
          </div>

          {/* Custom Fields */}
          {config.fields.map((field) => {
            if (field.hiddenUnlessDefinedOrRequired && !fieldData[field.slug]) return null
            return (
              <div key={field.slug} className="space-y-2">
                <Label>{field.title}</Label>
                {field.schema.kind === 'choice' && field.schema.choices ? (
                  <Select value={fieldData[field.slug] || ''} onValueChange={(v) => handleFieldChange(field.slug, v)}>
                    <SelectTrigger><SelectValue placeholder="Select..." /></SelectTrigger>
                    <SelectContent>
                      {field.schema.choices.map((c) => (
                        <SelectItem key={c} value={c}>{c}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : field.schema.kind === 'bool' ? (
                  <Select value={String(fieldData[field.slug] || false)} onValueChange={(v) => handleFieldChange(field.slug, v === 'true')}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="true">Yes</SelectItem>
                      <SelectItem value="false">No</SelectItem>
                    </SelectContent>
                  </Select>
                ) : field.schema.kind === 'number' ? (
                  <Input type="number" value={fieldData[field.slug] || ''} onChange={(e) => handleFieldChange(field.slug, Number(e.target.value))} />
                ) : (
                  <Input value={fieldData[field.slug] || ''} onChange={(e) => handleFieldChange(field.slug, e.target.value)} placeholder={field.description} />
                )}
                {field.description && <p className="text-xs text-muted-foreground">{field.description}</p>}
                {errors[`fieldData.${field.slug}`] && <p className="text-xs text-destructive">{errors[`fieldData.${field.slug}`]}</p>}
              </div>
            )
          })}

          {/* Transition status selector */}
          {isEditing && !isTransition && nextStatuses.length > 0 && (
            <div className="space-y-2">
              <Label>Transition to (optional)</Label>
              <Select value={selectedTransitStatus} onValueChange={setSelectedTransitStatus}>
                <SelectTrigger><SelectValue placeholder="Stay in current status" /></SelectTrigger>
                <SelectContent>
                  {nextStatuses.map((s) => (
                    <SelectItem key={s.slug} value={s.slug}>{s.title}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          )}

          {isTransition && targetStatus && (
            <div className="rounded-md bg-primary/10 p-3 text-sm">
              Transitioning to: <strong>{config.statuses.find((s) => s.slug === targetStatus)?.title || targetStatus}</strong>
            </div>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              {isTransition ? 'Confirm Transition' : isEditing ? 'Save Changes' : `Create ${nouns.singular}`}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
