'use client'

import type { IWorkflowCardEntry } from '@cadence/shared/types'
import { formatElapsedTime } from '@/lib/utils/format'
import { Badge } from '@/components/ui/badge'
import { cn } from '@/lib/utils'

interface Props {
  card: IWorkflowCardEntry
  isDragged: boolean
  onCardClick: (card: IWorkflowCardEntry) => void
  onDragStart: (e: React.DragEvent, card: IWorkflowCardEntry) => void
  onDragEnd: () => void
}

export function WorkflowCard({ card, isDragged, onCardClick, onDragStart, onDragEnd }: Props) {
  const elapsed = Date.now() - card.statusSince

  return (
    <div
      className={cn(
        'mb-3 cursor-pointer rounded-lg border bg-card p-4 shadow-sm transition-all duration-200',
        'hover:-translate-y-0.5 hover:border-primary/40 hover:shadow-md',
        isDragged && 'opacity-50'
      )}
      draggable
      onClick={() => onCardClick(card)}
      onDragStart={(e) => onDragStart(e, card)}
      onDragEnd={onDragEnd}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault()
          onCardClick(card)
        }
      }}
    >
      <div className="mb-2 flex items-start justify-between">
        <h3 className="text-sm font-medium leading-tight">{card.title}</h3>
        <span className="ml-2 shrink-0 text-xs text-muted-foreground">
          {formatElapsedTime(elapsed)}
        </span>
      </div>

      {card.description && (
        <p className="mb-2 line-clamp-2 text-xs text-muted-foreground">{card.description}</p>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {card.owner && (
          <Badge variant="secondary" className="text-xs">
            {card.owner}
          </Badge>
        )}
        {card.value > 0 && (
          <Badge variant="outline" className="text-xs">
            {card.value.toLocaleString()}฿
          </Badge>
        )}
      </div>
    </div>
  )
}
