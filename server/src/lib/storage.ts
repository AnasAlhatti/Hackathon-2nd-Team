import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from '@aws-sdk/client-s3'
import { getSignedUrl } from '@aws-sdk/s3-request-presigner'

let client: S3Client | undefined

function storage() {
  const { STORAGE_BUCKET: bucket, AWS_ENDPOINT_URL_S3: endpoint, AWS_REGION: region,
    AWS_ACCESS_KEY_ID: accessKeyId, AWS_SECRET_ACCESS_KEY: secretAccessKey } = process.env
  if (!bucket || !endpoint || !region || !accessKeyId || !secretAccessKey) {
    throw new Error('Object storage is not configured')
  }
  client ??= new S3Client({ region, endpoint, credentials: { accessKeyId, secretAccessKey },
    forcePathStyle: true, requestChecksumCalculation: 'WHEN_REQUIRED' })
  return { client, bucket }
}

// Small images stored inline in the database need no object storage.
const isInline = (key: string) => key.startsWith('data:')

export async function signedUrl(key: string | null): Promise<string | null> {
  if (!key) return null
  if (isInline(key)) return key
  const { client, bucket } = storage()
  return getSignedUrl(client, new GetObjectCommand({ Bucket: bucket, Key: key }), { expiresIn: 900 })
}

export async function putFile(key: string, file: Express.Multer.File) {
  const { client, bucket } = storage()
  await client.send(new PutObjectCommand({ Bucket: bucket, Key: key, Body: file.buffer, ContentType: file.mimetype,
    ContentDisposition: file.mimetype === 'application/pdf' ? 'attachment' : 'inline' }))
}

export async function discardFile(key: string | null) {
  if (!key || isInline(key)) return
  const { client, bucket } = storage()
  // A cleanup failure must not undo a successful profile update.
  try {
    await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }))
  } catch {
    console.warn('Could not remove an unreferenced upload')
  }
}
