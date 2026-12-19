'use client'

import type { WorkflowField } from '@cadence/shared/types'
import { Badge } from '@/components/ui/badge'

interface Props {
  fields: WorkflowField[]
}

export function FieldsEditor({ fields }: Props) {
  if (fields.length === 0) {
    return <p className="py-8 text-center text-sm text-muted-foreground">No custom fields defined.</p>
  }

  return (
    <div className="space-y-3">
      {fields.map((field) => (
        <div key={field.slug} className="rounded-lg border bg-card p-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2">
                <h4 className="font-medium">{field.title}</h4>
                <Badge variant="secondary" className="text-xs">{field.schema.kind}</Badge>
                {field.hiddenUnlessDefinedOrRequired && (
                  <Badge variant="outline" className="text-xs">Hidden</Badge>
                )}
              </div>
              <p className="mt-1 text-xs text-muted-foreground">
                Slug: <code className="rounded bg-muted px-1">{field.slug}</code>
              </p>
              {field.description && (
                <p className="mt-1 text-sm text-muted-foreground">{field.description}</p>
              )}
            </div>
          </div>

          {/* Schema details */}
          <div className="mt-3 flex flex-wrap gap-2 text-xs text-muted-foreground">
            {field.schema.kind === 'number' && (
              <>
                <span>Min: {field.schema.min}</span>
                <span>Max: {field.schema.max}</span>
                {field.schema.default !== undefined && <span>Default: {field.schema.default}</span>}
              </>
            )}
            {field.schema.kind === 'text' && (
              <>
                {field.schema.min !== undefined && <span>Min: {field.schema.min}</span>}
                {field.schema.max !== undefined && <span>Max: {field.schema.max}</span>}
                {field.schema.regex && <span>Regex: {field.schema.regex}</span>}
                {field.schema.asDocumentId && <Badge variant="outline" className="text-[10px]">Document ID</Badge>}
              </>
            )}
            {(field.schema.kind === 'choice' || field.schema.kind === 'multi-choice') && field.schema.choices && (
              <div className="flex flex-wrap gap-1">
                {field.schema.choices.map((c) => (
                  <Badge key={c} variant="outline" className="text-[10px]">{c}</Badge>
                ))}
              </div>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
