'use client'

import { Handle, Position } from '@xyflow/react'
import type { NodeProps } from '@xyflow/react'
import { Badge } from '@/components/ui/badge'

export type StatusNodeData = {
  label: string
  color: string
  terminal: boolean
  isDraft?: boolean
}

export function StatusNode({ data }: NodeProps) {
  const { label, color, terminal, isDraft } = data as StatusNodeData
  return (
    <div
      className="rounded-lg border-2 bg-card px-4 py-3 shadow-sm"
      style={{ borderColor: color, minWidth: 140 }}
    >
      <Handle type="target" position={Position.Top} className="!bg-muted-foreground" />
      <div className="flex items-center gap-2">
        <div className="h-3 w-3 rounded-full" style={{ backgroundColor: color }} />
        <span className="text-sm font-medium">{label}</span>
      </div>
      <div className="mt-1 flex gap-1">
        {isDraft && <Badge variant="secondary" className="text-[10px]">Start</Badge>}
        {terminal && <Badge variant="outline" className="text-[10px]">Terminal</Badge>}
      </div>
      <Handle type="source" position={Position.Bottom} className="!bg-muted-foreground" />
    </div>
  )
}
