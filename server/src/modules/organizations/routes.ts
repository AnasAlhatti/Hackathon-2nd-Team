import { ALLOWED_FILE_TYPES, idSchema, MAX_FILE_BYTES, updateOrganizationSchema } from '@volunteer-hours/shared'
import { Router, type Request, type Response } from 'express'
import multer from 'multer'
import { requireRole, session } from '../../middleware/auth.ts'
import { HttpError } from '../../middleware/errorHandler.ts'
import { getOrganization, licenseUrl, replaceFile, resubmitOrganization, updateOrganization, type FileKind } from './service.ts'

export const organizationsRouter = Router()

organizationsRouter.get('/organizations/me', async (req, res) => {
  const actor = await requireRole(req, 'ORGANIZATION')
  res.json(await getOrganization(actor.organizationId!))
})

organizationsRouter.patch('/organizations/me', async (req, res) => {
  const actor = await requireRole(req, 'ORGANIZATION')
  res.json(await updateOrganization(actor.organizationId!, updateOrganizationSchema.parse(req.body)))
})

organizationsRouter.post('/organizations/me/resubmit', async (req, res) => {
  const actor = await requireRole(req, 'ORGANIZATION')
  res.json(await resubmitOrganization(actor.organizationId!))
})

organizationsRouter.get('/organizations/:id/license', async (req, res) => {
  const actor = await session(req)
  const id = idSchema.parse(req.params.id)
  if (actor.role === 'VOLUNTEER') throw new HttpError(403, 'FORBIDDEN', 'Access denied')
  if (actor.role !== 'ADMIN' && actor.organizationId !== id) throw new HttpError(404, 'NOT_FOUND', 'License file not found')
  res.json(await licenseUrl(id))
})

const upload = multer({ storage: multer.memoryStorage(), limits: {
  fileSize: MAX_FILE_BYTES + 1, files: 1, fields: 0,
} }).single('file')

const signatures = {
  'image/jpeg': Buffer.from([0xff, 0xd8, 0xff]),
  'image/png': Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  'application/pdf': Buffer.from('%PDF-'),
}

function handleUpload(kind: FileKind) {
  return async (req: Request, res: Response) => {
    const actor = await requireRole(req, kind === 'photo' ? 'VOLUNTEER' : 'ORGANIZATION')
    if (actor.organizationStatus === 'SUSPENDED') throw new HttpError(409, 'INVALID_STATE', 'A suspended organization cannot edit its profile')
    await new Promise<void>((resolve, reject) => upload(req, res, err => {
      if (!err) return resolve()
      if (err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE') {
        return reject(new HttpError(413, 'FILE_TOO_LARGE', 'Files must be 5 MB or smaller'))
      }
      reject(new HttpError(400, 'BAD_REQUEST', 'Expected a multipart upload with one file field'))
    }))
    const file = req.file
    if (!file) throw new HttpError(400, 'BAD_REQUEST', 'Missing file field')
    if (file.size > MAX_FILE_BYTES) throw new HttpError(413, 'FILE_TOO_LARGE', 'Files must be 5 MB or smaller')
    const type = ALLOWED_FILE_TYPES.find(value => value === file.mimetype)
    if (!type || (type === 'application/pdf' && kind !== 'license') ||
      !file.buffer.subarray(0, signatures[type].length).equals(signatures[type])) {
      throw new HttpError(415, 'UNSUPPORTED_FILE_TYPE', 'Unsupported file type')
    }
    const result = await replaceFile(kind === 'photo' ? actor.volunteerId! : actor.organizationId!, kind, file)
    if (kind === 'license') res.sendStatus(204)
    else res.json(result)
  }
}

organizationsRouter.put('/organizations/me/license', handleUpload('license'))
organizationsRouter.put('/organizations/me/logo', handleUpload('logo'))
organizationsRouter.put('/volunteers/me/photo', handleUpload('photo'))
