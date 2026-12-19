'use client'

import { useMemo } from 'react'
import { ReactFlow, Background, Controls, type Node, type Edge, Position } from '@xyflow/react'
import dagre from 'dagre'
import type { WorkflowConfiguration } from '@cadence/shared/types'
import { StatusNode, type StatusNodeData } from './status-node'

const nodeTypes = { status: StatusNode }

const NODE_WIDTH = 160
const NODE_HEIGHT = 70

function layoutElements(nodes: Node[], edges: Edge[], direction = 'TB') {
  const g = new dagre.graphlib.Graph().setDefaultEdgeLabel(() => ({}))
  g.setGraph({ rankdir: direction, nodesep: 60, ranksep: 80 })

  for (const node of nodes) {
    g.setNode(node.id, { width: NODE_WIDTH, height: NODE_HEIGHT })
  }
  for (const edge of edges) {
    g.setEdge(edge.source, edge.target)
  }

  dagre.layout(g)

  return nodes.map((node) => {
    const pos = g.node(node.id)
    return {
      ...node,
      position: { x: pos.x - NODE_WIDTH / 2, y: pos.y - NODE_HEIGHT / 2 },
      targetPosition: Position.Top,
      sourcePosition: Position.Bottom,
    }
  })
}

interface Props {
  config: WorkflowConfiguration
}

export function WorkflowFlowDiagram({ config }: Props) {
  const { nodes, edges } = useMemo(() => {
    const rawNodes: Node[] = [
      {
        id: 'draft',
        type: 'status',
        position: { x: 0, y: 0 },
        data: { label: 'Draft', color: '#9CA3AF', terminal: false, isDraft: true } satisfies StatusNodeData,
      },
      ...config.statuses.map((s) => ({
        id: s.slug,
        type: 'status' as const,
        position: { x: 0, y: 0 },
        data: { label: s.title, color: s.ui.color, terminal: s.terminal, isDraft: false } satisfies StatusNodeData,
      })),
    ]

    const rawEdges: Edge[] = []
    for (const status of config.statuses) {
      for (const from of status.precondition.from) {
        rawEdges.push({
          id: `${from}->${status.slug}`,
          source: from,
          target: status.slug,
          animated: false,
          style: { stroke: status.ui.color, strokeWidth: 2 },
        })
      }
    }

    const layouted = layoutElements(rawNodes, rawEdges)
    return { nodes: layouted, edges: rawEdges }
  }, [config])

  return (
    <div className="h-[500px] w-full rounded-lg border bg-background">
      <ReactFlow
        nodes={nodes}
        edges={edges}
        nodeTypes={nodeTypes}
        fitView
        nodesDraggable={false}
        nodesConnectable={false}
        elementsSelectable={false}
        proOptions={{ hideAttribution: true }}
      >
        <Background />
        <Controls showInteractive={false} />
      </ReactFlow>
    </div>
  )
}
