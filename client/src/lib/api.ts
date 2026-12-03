import { healthSchema, type Health } from '@volunteer-hours/shared'

export async function getHealth(): Promise<Health> {
  const response = await fetch('/api/health')
  if (!response.ok) throw new Error(`Request failed: ${response.status}`)
  return healthSchema.parse(await response.json())
}
