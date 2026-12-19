import type { ILiveUpdateListenerBuilder } from '@/lib/models/live-update'
import type {
  WorkflowConfiguration,
  WorkflowStatus,
  IWorkflowCardEntry
} from '@cadence/shared/types'
import type { z } from 'zod'

export type IWorkflowCardEntryCreation = Pick<
  IWorkflowCardEntry,
  'title' | 'description' | 'value' | 'fieldData' | 'type' | 'owner'
>
export type IWorkflowCardEntryModification = Partial<
  Omit<
    IWorkflowCardEntry,
    | 'workflowCardId'
    | 'workflowId'
    | 'createdBy'
    | 'createdAt'
    | 'updatedBy'
    | 'updatedAt'
    | 'status'
    | 'statusSince'
  >
>

export interface IWorkflowCardEngine {
  configuration: Promise<WorkflowConfiguration>
  makeNewCard(creationPayload: IWorkflowCardEntryCreation): Promise<string>
  updateCardDetail(workflowCardId: string, payload: IWorkflowCardEntryModification): Promise<void>
  attemptToTransitCard(
    workflowCardId: string,
    toStatus: string,
    payload: IWorkflowCardEntryModification
  ): Promise<void>
  deleteCard(workflowCardId: string): Promise<void>
  getCard(workflowCardId: string): Promise<IWorkflowCardEntry>
  getCardSchema(status?: string): Promise<z.ZodObject<any>>
  getNextStatuses(currentCardStatus: string): Promise<WorkflowStatus[]>
  listenForCards(workflowId: string): ILiveUpdateListenerBuilder<IWorkflowCardEntry>
}
