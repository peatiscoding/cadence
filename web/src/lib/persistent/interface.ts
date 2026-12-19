import type {
  WorkflowConfiguration,
  IWorkflowCardEntry,
  ActivityLog,
  StatusStats
} from '@cadence/shared/types'
import type { ILiveUpdateListenerBuilder } from '@/lib/models/live-update'

/**
 * Storage Interface does not have
 * any concern about the Data Integrity.
 * It only convert data from given payload to save it correctly on DB.
 */
export interface IWorkflowCardStorage {
  createCard(workflowId: string, author: string, creationPayload: any): Promise<string>
  createCardWithId(
    workflowId: string,
    cardId: string,
    author: string,
    creationPayload: any
  ): Promise<string>
  updateCard(
    workflowId: string,
    workflowCardId: string,
    author: string,
    payload: any
  ): Promise<void>
  transitCard(workflowId: string, workflowCardId: string, payload: any): Promise<void>
  getCard(workflowId: string, workflowCardId: string): Promise<IWorkflowCardEntry>
  listenForCards(workflowId: string): ILiveUpdateListenerBuilder<IWorkflowCardEntry>
  deleteCard(workflowId: string, workflowCardId: string): Promise<void>
}

export interface IWorkflowConfigurationStorage {
  loadConfig(workflowId: string): Promise<WorkflowConfiguration>
  listWorkflows(): Promise<{ workflows: Array<WorkflowConfiguration & { workflowId: string }> }>
  isSupportDynamicWorkflows(): boolean
}

export interface IWorkflowConfigurationDynamicStorage extends IWorkflowConfigurationStorage {
  setConfig(workflowId: string, configuration: WorkflowConfiguration): Promise<void>
  deleteConfig(workflowId: string): Promise<void>
  deleteConfig(...allWorkflowIds: string[]): Promise<void>
}

export interface IActivityStorage {
  listenForRecentActivities(limitCount?: number): ILiveUpdateListenerBuilder<ActivityLog>
}

export interface IStatsStorage {
  getWorkflowStats(workflowId: string): Promise<Record<string, StatusStats | null>>
  getAllWorkflowStats(
    workflowIds: string[]
  ): Promise<Record<string, Record<string, StatusStats | null>>>
}
