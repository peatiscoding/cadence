import type { IAuthenticationProvider } from '@/lib/authentication/interface'
import type { IWorkflowCardStorage } from '@/lib/persistent/interface'
import type {
  WorkflowConfiguration,
  WorkflowStatus,
  IWorkflowCardEntry
} from '@cadence/shared/types'
import { findIdentifierField, validateAllPreconditions } from '@cadence/shared/utils'
import type {
  IWorkflowCardEngine,
  IWorkflowCardEntryCreation,
  IWorkflowCardEntryModification
} from './interface'
import { STATUS_DRAFT } from '@cadence/shared/models/status'
import { USE_SERVER_TIMESTAMP } from '@/lib/persistent/constant'
import { z } from 'zod'

export class WorkflowCardEngine implements IWorkflowCardEngine {
  public constructor(
    public readonly workflowId: string,
    public readonly configuration: Promise<WorkflowConfiguration>,
    public readonly auth: IAuthenticationProvider,
    protected readonly storage: IWorkflowCardStorage
  ) {}

  async makeNewCard(creationPayload: IWorkflowCardEntryCreation): Promise<string> {
    const userSsoId = await this.auth.getCurrentUid()
    const config = await this.configuration
    const schema = await this.getCardSchema(STATUS_DRAFT)
    try {
      schema.parse(creationPayload)
    } catch (error) {
      throw new Error(
        `Card validation failed: ${error instanceof z.ZodError ? error.errors.map((e) => e.message).join(', ') : error}`
      )
    }
    const identifierField = findIdentifierField(config.fields)
    const cardPayload = { ...creationPayload, status: STATUS_DRAFT, statusSince: USE_SERVER_TIMESTAMP }

    if (identifierField) {
      const identifierValue = creationPayload.fieldData?.[identifierField.slug]
      if (!identifierValue || typeof identifierValue !== 'string') {
        throw new Error(
          `Identifier field '${identifierField.title}' is required and must be a non-empty string`
        )
      }
      const modifiedFieldData = { ...cardPayload.fieldData }
      delete modifiedFieldData[identifierField.slug]
      cardPayload.fieldData = modifiedFieldData
      return this.storage.createCardWithId(this.workflowId, identifierValue, userSsoId, cardPayload)
    } else {
      return this.storage.createCard(this.workflowId, userSsoId, cardPayload)
    }
  }

  async updateCardDetail(
    workflowCardId: string,
    payload: IWorkflowCardEntryModification
  ): Promise<void> {
    if ((payload as any).status) {
      throw new Error(`Update status is disallowed`)
    }
    const config = await this.configuration
    const identifierField = findIdentifierField(config.fields)
    if (identifierField && payload.fieldData?.[identifierField.slug] !== undefined) {
      delete payload.fieldData[identifierField.slug]
    }
    if (payload.type !== undefined) {
      const allowedTypes = config.types?.map((type) => type.slug) || []
      if (allowedTypes.length > 0 && !allowedTypes.includes(payload.type)) {
        throw new Error(
          `Invalid card type: ${payload.type}. Allowed types: ${allowedTypes.join(', ')}`
        )
      }
    }
    const userSsoId = await this.auth.getCurrentUid()
    return this.storage.updateCard(this.workflowId, workflowCardId, userSsoId, payload)
  }

  async attemptToTransitCard(
    workflowCardId: string,
    toStatus: string,
    payload: IWorkflowCardEntryModification
  ): Promise<void> {
    const userSsoId = await this.auth.getCurrentUid()
    const config = await this.configuration
    const newStatusConfig = config.statuses.find((a) => a.slug === toStatus)
    if (!newStatusConfig) {
      throw new Error(`Unknown new status: ${toStatus}`)
    }
    const currentCard = await this.getCard(workflowCardId)
    validateAllPreconditions(
      newStatusConfig,
      currentCard.status,
      userSsoId,
      userSsoId,
      currentCard,
      { fieldData: payload.fieldData || {} }
    )
    await this.storage.transitCard(this.workflowId, workflowCardId, {
      ...payload,
      status: toStatus
    })
  }

  async deleteCard(workflowCardId: string): Promise<void> {
    await this.storage.deleteCard(this.workflowId, workflowCardId)
  }

  async getNextStatuses(currentCardStatus: string): Promise<WorkflowStatus[]> {
    const config = await this.configuration
    const currentUser = await this.auth.getCurrentUid()
    return config.statuses.filter((status) => {
      if (status.slug === currentCardStatus) return false
      const precondition = status.precondition
      if (precondition.from.length > 0 && !precondition.from.includes(currentCardStatus)) return false
      if (precondition.users && precondition.users.length > 0 && !precondition.users.includes(currentUser)) return false
      return true
    })
  }

  listenForCards(workflowId: string) {
    const builder = this.storage.listenForCards(workflowId)
    this.configuration
      .then((config) => {
        const identifierField = findIdentifierField(config.fields)
        if (identifierField) {
          builder.map((change) => {
            if (change.data.fieldData) {
              change.data.fieldData[identifierField.slug] = change.data.workflowCardId
            }
            return change
          })
        }
      })
      .catch((error) => {
        console.error('Failed to setup identifier field transformer:', error)
      })
    return builder
  }

  async getCard(workflowCardId: string): Promise<IWorkflowCardEntry> {
    const card = await this.storage.getCard(this.workflowId, workflowCardId)
    const config = await this.configuration
    const identifierField = findIdentifierField(config.fields)
    if (identifierField && card.fieldData) {
      card.fieldData[identifierField.slug] = card.workflowCardId
    }
    return card
  }

  async getCardSchema(status: string = STATUS_DRAFT): Promise<z.ZodObject<any>> {
    const config = await this.configuration
    const statusConfig = config.statuses.find((s) => s.slug === status)
    if (!statusConfig && status !== STATUS_DRAFT) {
      throw new Error(`Unknown status: ${status}`)
    }
    let requiredFields = statusConfig?.precondition?.required || []
    if (status === STATUS_DRAFT) {
      const identifierField = findIdentifierField(config.fields)
      if (identifierField && !requiredFields.includes(identifierField.slug)) {
        requiredFields = [...requiredFields, identifierField.slug]
      }
    }
    const allowedTypes = config.types?.map((type) => type.slug) || []
    let typeSchema: z.ZodTypeAny
    if (allowedTypes.length > 0) {
      typeSchema = z.enum(allowedTypes as [string, ...string[]], {
        errorMap: () => ({ message: 'Invalid card type' })
      })
    } else {
      typeSchema = z.string().default('')
    }
    const fieldDataSchema: Record<string, z.ZodTypeAny> = {}
    for (const field of config.fields) {
      const isRequired = requiredFields.includes(field.slug)
      let fieldSchema: z.ZodTypeAny
      switch (field.schema.kind) {
        case 'number': {
          let numSchema = z.number()
          if (field.schema.min !== undefined) numSchema = numSchema.min(field.schema.min)
          if (field.schema.max !== undefined) numSchema = numSchema.max(field.schema.max)
          fieldSchema = numSchema
          break
        }
        case 'text': {
          let textSchema = z.string()
          if (field.schema.min !== undefined) textSchema = textSchema.min(field.schema.min)
          if (field.schema.max !== undefined) textSchema = textSchema.max(field.schema.max)
          if (field.schema.regex) textSchema = textSchema.regex(new RegExp(field.schema.regex))
          fieldSchema = textSchema
          break
        }
        case 'choice': {
          const choices = field.schema.choices || []
          fieldSchema = z.enum(choices.length > 0 ? (choices as [string, ...string[]]) : [''])
          break
        }
        case 'multi-choice': {
          const multiChoices = field.schema.choices || []
          fieldSchema = z.array(
            z.enum(multiChoices.length > 0 ? (multiChoices as [string, ...string[]]) : [''])
          )
          break
        }
        case 'bool':
          fieldSchema = z.boolean()
          break
        case 'url':
          fieldSchema = z.string().url('Must be a valid URL')
          break
        default:
          fieldSchema = z.any()
      }
      if (isRequired) {
        if (field.schema.kind === 'text') {
          fieldSchema = (fieldSchema as z.ZodString).min(1, `${field.title} is required`)
        }
      } else {
        fieldSchema = fieldSchema.optional()
        if ('default' in field.schema && field.schema.default !== undefined) {
          switch (field.schema.kind) {
            case 'number':
            case 'text':
            case 'choice':
            case 'bool':
              fieldSchema = fieldSchema.default(field.schema.default)
              break
            case 'multi-choice':
              if (typeof field.schema.default === 'string') {
                fieldSchema = fieldSchema.default(field.schema.default.split(','))
              }
              break
          }
        }
      }
      fieldDataSchema[field.slug] = fieldSchema
    }
    return z.object({
      title: z.string().min(1, 'Title is required'),
      description: z.string().default(''),
      value: z.number().default(0),
      type: typeSchema,
      owner: z.string().default(''),
      fieldData: z.object(fieldDataSchema).default({})
    })
  }
}
