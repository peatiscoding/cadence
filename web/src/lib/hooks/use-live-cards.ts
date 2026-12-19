'use client'

import { useEffect, useState } from 'react'
import type { IWorkflowCardEntry } from '@cadence/shared/types'
import type { IWorkflowCardEngine } from '@/lib/workflow/interface'

export function useLiveCards(engine: IWorkflowCardEngine, workflowId: string) {
  const [cards, setCards] = useState<IWorkflowCardEntry[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    setCards([])
    setLoading(true)

    const unsub = engine
      .listenForCards(workflowId)
      .onDataChanges((changes) => {
        setCards((prev) => {
          let updated = [...prev]
          for (const change of changes) {
            const cardData = change.data
            switch (change.type) {
              case 'added':
                if (!updated.find((c) => c.workflowCardId === cardData.workflowCardId)) {
                  updated.push(cardData)
                }
                break
              case 'modified':
                updated = updated.map((c) =>
                  c.workflowCardId === cardData.workflowCardId ? cardData : c
                )
                break
              case 'removed':
                updated = updated.filter((c) => c.workflowCardId !== cardData.workflowCardId)
                break
            }
          }
          return updated
        })
        setLoading(false)
      })
      .listen()

    return unsub
  }, [engine, workflowId])

  return { cards, loading }
}
