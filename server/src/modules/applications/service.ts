import { randomBytes, randomInt } from 'node:crypto'
import { SHORT_CODE_LENGTH, type Apply, type Question } from '@volunteer-hours/shared'
import { ZodError } from 'zod'
import type { Prisma } from '../../generated/prisma/client.ts'
import { getDb } from '../../lib/db.ts'
import { serializable } from '../../lib/transaction.ts'
import { HttpError } from '../../middleware/errorHandler.ts'
import { ownedTask, requireOpen } from '../tasks/service.ts'
import { profileView, volunteerInclude } from '../volunteers/service.ts'
import { applicationView } from './view.ts'

function checkAnswers(answers: Apply['answers'], questions: Question[]) {
  const ids = new Set<string>()
  const invalid = (message: string) => new ZodError([{ code: 'custom', path: ['answers'], message }])
  for (const { questionId, value } of answers) {
    const question = questions.find(q => q.id === questionId)
    if (!question || ids.has(questionId)) throw invalid('Answers must refer to different questions on this task')
    if (question.type === 'YES_NO' && !['yes', 'no'].includes(value)) throw invalid('Answer yes or no')
    if (question.type === 'CHOICE' && !question.options.includes(value)) throw invalid('Choose one of the listed options')
    ids.add(questionId)
  }
  if (questions.some(q => q.required && !ids.has(q.id))) throw invalid('Answer all required questions')
}

async function checkSeats(tx: Prisma.TransactionClient, task: { id: string, seats: number }) {
  if (await tx.application.count({ where: { taskId: task.id, status: 'ACCEPTED' } }) >= task.seats) {
    throw new HttpError(409, 'TASK_FULL', 'This task is full')
  }
}

export async function apply(taskId: string, volunteerId: string, input: Apply) {
  return serializable(async tx => {
    const task = await tx.task.findUnique({ where: { id: taskId }, include: {
      organization: { select: { status: true, userId: true } }, questions: true,
    } })
    if (!task) throw new HttpError(404, 'NOT_FOUND', 'Task not found')
    requireOpen(task)
    const existing = await tx.application.findUnique({ where: { taskId_volunteerId: { taskId, volunteerId } } })
    if (existing?.status === 'REJECTED') throw new HttpError(409, 'APPLICATION_REJECTED', 'Your application was rejected')
    if (existing?.status === 'PENDING' || existing?.status === 'ACCEPTED') throw new HttpError(409, 'ALREADY_APPLIED', 'You have already applied')
    await checkSeats(tx, task)
    checkAnswers(input.answers, task.questions)
    const answers = { create: input.answers }
    const app = existing
      ? await tx.application.update({ where: { id: existing.id }, data: { status: 'PENDING', rejectionReason: null, qrToken: null, shortCode: null, answers: { deleteMany: {}, ...answers } } })
      : await tx.application.create({ data: { taskId, volunteerId, answers } })
    await tx.notification.create({ data: {
      userId: task.organization.userId, type: 'APPLICATION_RECEIVED', message: 'New application for ' + task.title + '.', link: '/tasks/' + taskId,
    } })
    return applicationView(app, task)
  })
}

function overlaps(task: { id: string, startsAt: Date, endsAt: Date }): Prisma.ApplicationWhereInput {
  return { status: 'ACCEPTED', taskId: { not: task.id }, task: { startsAt: { lt: task.endsAt }, endsAt: { gt: task.startsAt } } }
}

export async function applicants(taskId: string, organizationId: string) {
  const db = getDb()
  const task = await ownedTask(db, taskId, organizationId)
  const apps = await db.application.findMany({ where: { taskId }, orderBy: { createdAt: 'asc' }, include: {
    volunteer: { include: volunteerInclude }, answers: { include: { question: { select: { text: true } } } },
  } })
  const conflicts = await db.application.findMany({ where: {
    volunteerId: { in: apps.map(app => app.volunteerId) }, ...overlaps(task),
  }, select: { volunteerId: true } })
  const conflicted = new Set(conflicts.map(app => app.volunteerId))
  return Promise.all(apps.map(async app => ({
    ...applicationView(app, task), volunteer: await profileView(app.volunteer),
    answers: app.answers.map(answer => ({ questionId: answer.questionId, question: answer.question.text, value: answer.value })),
    hasTimeConflict: conflicted.has(app.volunteerId),
  })))
}

async function availableCode(tx: Prisma.TransactionClient, taskId: string) {
  const alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ'
  for (;;) {
    const code = Array.from({ length: SHORT_CODE_LENGTH }, () => alphabet[randomInt(alphabet.length)]).join('')
    if (!await tx.application.count({ where: { taskId, shortCode: code } })) return code
  }
}

export async function decide(id: string, organizationId: string, action: 'accept' | 'reject', reason?: string) {
  return serializable(async tx => {
    const app = await tx.application.findFirst({ where: { id, task: { organizationId } }, include: {
      task: { include: { organization: { select: { status: true } } } }, volunteer: { select: { userId: true } },
    } })
    if (!app) throw new HttpError(404, 'NOT_FOUND', 'Application not found')
    requireOpen(app.task)
    if (app.status !== 'PENDING') throw new HttpError(409, 'INVALID_STATE', 'The application must be pending')
    let decision: Prisma.ApplicationUpdateInput
    if (action === 'accept') {
      await checkSeats(tx, app.task)
      if (await tx.application.count({ where: { volunteerId: app.volunteerId, ...overlaps(app.task) } })) {
        throw new HttpError(409, 'TIME_CONFLICT', 'The volunteer is accepted on an overlapping task')
      }
      decision = { status: 'ACCEPTED', qrToken: randomBytes(32).toString('base64url'), shortCode: await availableCode(tx, app.taskId) }
    } else {
      decision = { status: 'REJECTED', rejectionReason: reason ?? null }
    }
    const updated = await tx.application.update({ where: { id }, data: decision })
    await tx.notification.create({ data: {
      userId: app.volunteer.userId, type: action === 'accept' ? 'APPLICATION_ACCEPTED' : 'APPLICATION_REJECTED',
      message: 'Your application for ' + app.task.title + ' was ' + (action === 'accept' ? 'accepted.' : 'rejected.'), link: '/tasks/' + app.taskId,
    } })
    return applicationView(updated, app.task)
  })
}

export async function withdraw(id: string, volunteerId: string) {
  return serializable(async tx => {
    const app = await tx.application.findFirst({ where: { id, volunteerId }, include: {
      task: { include: { organization: { select: { userId: true, status: true } } } },
    } })
    if (!app) throw new HttpError(404, 'NOT_FOUND', 'Application not found')
    requireOpen(app.task)
    if (app.status !== 'ACCEPTED' && app.status !== 'PENDING') throw new HttpError(409, 'INVALID_STATE', 'Only active applications can be withdrawn')
    const updated = await tx.application.update({ where: { id }, data: { status: 'WITHDRAWN', qrToken: null, shortCode: null } })
    if (app.status === 'ACCEPTED') await tx.notification.create({ data: {
      userId: app.task.organization.userId, type: 'APPLICATION_WITHDRAWN', message: 'An accepted volunteer withdrew from ' + app.task.title + '.', link: '/tasks/' + app.taskId,
    } })
    return applicationView(updated, app.task)
  })
}
