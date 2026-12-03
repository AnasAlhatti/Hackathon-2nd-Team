import { z } from 'zod'
import {
  applicationStatusSchema,
  dateTimeSchema,
  idSchema,
  locationSchema,
  questionTypeSchema,
  taskCategorySchema,
  taskStatusSchema,
} from './common.ts'
import {
  organizationPublicSchema,
  organizationSummarySchema,
} from './organizations.ts'

export const MAX_QUESTIONS = 5

export const questionInputSchema = z
  .object({
    text: z.string().trim().min(1).max(200),
    type: questionTypeSchema,
    options: z.array(z.string().trim().min(1).max(100)).max(10),
    required: z.boolean(),
  })
  .refine(
    (q) => (q.type === 'CHOICE' ? q.options.length >= 2 : q.options.length === 0),
    {
      path: ['options'],
      message: 'CHOICE needs at least 2 options; other types take none',
    },
  )
export type QuestionInput = z.infer<typeof questionInputSchema>

export const questionSchema = z.object({
  id: idSchema,
  text: z.string(),
  type: questionTypeSchema,
  options: z.array(z.string()),
  required: z.boolean(),
})
export type Question = z.infer<typeof questionSchema>

// No .default() here: updateTaskSchema is a partial of this object.
const taskFields = z.object({
  title: z.string().trim().min(3).max(120),
  description: z.string().trim().min(1).max(3000),
  category: taskCategorySchema,
  extraInfo: z.string().trim().max(3000).nullable(),
  location: locationSchema,
  startsAt: dateTimeSchema,
  endsAt: dateTimeSchema,
  seats: z.number().int().min(1).max(1000),
  questions: z.array(questionInputSchema).max(MAX_QUESTIONS),
})

export const createTaskSchema = taskFields.refine(
  (task) => Date.parse(task.endsAt) > Date.parse(task.startsAt),
  { path: ['endsAt'], message: 'endsAt must be after startsAt' },
)
export type CreateTask = z.infer<typeof createTaskSchema>

export const updateTaskSchema = taskFields.partial()
export type UpdateTask = z.infer<typeof updateTaskSchema>

export const listTasksQuerySchema = z.object({
  category: taskCategorySchema.optional(),
})
export type ListTasksQuery = z.infer<typeof listTasksQuerySchema>

export const taskSummarySchema = z.object({
  id: idSchema,
  title: z.string(),
  category: taskCategorySchema,
  location: locationSchema,
  startsAt: dateTimeSchema,
  endsAt: dateTimeSchema,
  seats: z.number().int(),
  acceptedCount: z.number().int(),
  status: taskStatusSchema,
  organization: organizationSummarySchema,
})
export type TaskSummary = z.infer<typeof taskSummarySchema>

export const taskDetailSchema = taskSummarySchema.extend({
  description: z.string(),
  extraInfo: z.string().nullable(),
  statusReason: z.string().nullable(),
  questions: z.array(questionSchema),
  hasApplications: z.boolean(),
  organization: organizationPublicSchema,
  myApplication: z
    .object({ id: idSchema, status: applicationStatusSchema })
    .nullable(),
})
export type TaskDetail = z.infer<typeof taskDetailSchema>

export const taskListSchema = z.object({ items: z.array(taskSummarySchema) })
export type TaskList = z.infer<typeof taskListSchema>

export const organizationTaskSchema = taskSummarySchema.extend({
  pendingCount: z.number().int(),
  hasApplications: z.boolean(),
  statusReason: z.string().nullable(),
})
export type OrganizationTask = z.infer<typeof organizationTaskSchema>

export const organizationTaskListSchema = z.object({
  items: z.array(organizationTaskSchema),
})
export type OrganizationTaskList = z.infer<typeof organizationTaskListSchema>
