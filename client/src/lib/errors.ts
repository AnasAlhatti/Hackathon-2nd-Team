import { ApiError, type ClientErrorCode } from './api.ts'

// What the UI shows is decided by `error.code`, never by the server message.
const MESSAGES: Partial<Record<ClientErrorCode, string>> = {
  NETWORK_ERROR: 'We could not reach LIVO. Check your connection and try again.',
  BAD_RESPONSE: 'We received something unexpected. Please try again.',
  VALIDATION_ERROR: 'Some fields need your attention.',
  BAD_REQUEST: 'That request could not be processed.',
  UNAUTHENTICATED: 'Please sign in to continue.',
  INVALID_CREDENTIALS: 'The email or password is incorrect.',
  FORBIDDEN: 'Your account cannot do this.',
  ORGANIZATION_NOT_APPROVED: 'Your organization must be approved before you can do this.',
  NOT_FOUND: 'We could not find what you were looking for.',
  EMAIL_TAKEN: 'An account with this email already exists.',
  INVALID_STATE: 'This action no longer fits the current status. Refresh and try again.',
  TASK_NOT_OPEN: 'This task has started, or is no longer open.',
  TASK_FULL: 'All seats for this task are taken.',
  TIME_CONFLICT: 'This volunteer is already confirmed for another task at the same time.',
  ALREADY_APPLIED: 'You have already applied to this task.',
  APPLICATION_REJECTED: 'Your earlier application to this task was not accepted.',
  TASK_HAS_APPLICATIONS: 'A task that has applications cannot be deleted. Cancel it instead.',
  FIELD_LOCKED: 'Only the description, extra info and seats can change after the first application.',
  SEATS_BELOW_ACCEPTED: 'Seats cannot be fewer than the volunteers already accepted.',
  INVALID_CODE: 'This code does not belong to this task.',
  ALREADY_ATTENDED: 'Attendance was already recorded for this volunteer.',
  OUTSIDE_SCAN_WINDOW: 'Scanning opens 30 minutes before the start and closes when the task ends.',
  NOT_ENOUGH_DATA: 'There are no applications in this period yet, so there is nothing to analyze.',
  FILE_TOO_LARGE: 'The file is larger than 5 MB.',
  UNSUPPORTED_FILE_TYPE: 'Please upload a JPG, PNG or PDF file.',
  RATE_LIMITED: 'You have reached the hourly limit. Please try again later.',
  AI_UNAVAILABLE: 'The assistant is unavailable right now.',
  INTERNAL_ERROR: 'Something went wrong on our side. Please try again.',
}

export function errorMessage(error: unknown): string {
  if (error instanceof ApiError) return MESSAGES[error.code] ?? 'Something went wrong. Please try again.'
  return 'Something went wrong. Please try again.'
}

/** A Zod issue, from a local safeParse or from VALIDATION_ERROR details. */
type IssueLike = {
  path?: PropertyKey[]
  code?: string
  origin?: string
  format?: string
  expected?: string
  minimum?: number | bigint
  maximum?: number | bigint
}

/**
 * Plain wording for a Zod issue, chosen from its code and limits. The shared
 * schemas use Zod's default messages ("Too small: expected string to have
 * >=3 characters"), which are not meant for users. Pages can still override a
 * field's message, as the task form does for its own rules.
 */
function issueText(issue: IssueLike): string {
  const min = Number(issue.minimum)
  const max = Number(issue.maximum)
  switch (issue.code) {
    case 'too_small':
      if (issue.origin === 'string') return min <= 1 ? 'This field is required.' : `Use at least ${min} characters.`
      if (issue.origin === 'array') return `Add at least ${min}.`
      return `Must be at least ${min}.`
    case 'too_big':
      if (issue.origin === 'string') return `Use at most ${max} characters.`
      if (issue.origin === 'array') return `Add no more than ${max}.`
      return `Must be at most ${max}.`
    case 'invalid_format':
      if (issue.format === 'email') return 'Enter a valid email address.'
      if (issue.format === 'url') return 'Enter a full web address, like https://example.org.'
      if (issue.format === 'datetime') return 'Choose a date and time.'
      return 'Check the format.'
    case 'invalid_type':
      if (issue.expected === 'int') return 'Use a whole number.'
      if (issue.expected === 'number') return 'Enter a number.'
      return 'This field is required.'
    case 'invalid_value':
      return 'Choose one of the options.'
    default:
      return 'Check this value.'
  }
}

function toFields(issues: IssueLike[]): Record<string, string> {
  const out: Record<string, string> = {}
  for (const issue of issues) {
    const key = issue.path?.map(String).join('.')
    if (key && !out[key]) out[key] = issueText(issue)
  }
  return out
}

/** Field errors from a VALIDATION_ERROR response, keyed by the dotted path. */
export function fieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof ApiError) || error.code !== 'VALIDATION_ERROR' || !Array.isArray(error.details)) return {}
  return toFields(error.details as IssueLike[])
}

/** Turn Zod issues from a local safeParse into a flat field → message map. */
export function issuesToFields(issues: readonly IssueLike[]) {
  return toFields([...issues])
}
