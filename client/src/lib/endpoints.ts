/**
 * Every endpoint from docs/api.md, one function each.
 * Shapes and schemas come from @volunteer-hours/shared; nothing is redefined here.
 */
import {
  adminOrganizationListSchema,
  adminTaskListSchema,
  analysisSchema,
  applicantListSchema,
  applicationSchema,
  askResponseSchema,
  attendanceResultSchema,
  authResponseSchema,
  badgeListSchema,
  fileUrlSchema,
  meResponseSchema,
  myApplicationListSchema,
  notificationListSchema,
  organizationSchema,
  organizationTaskListSchema,
  organizationTaskSchema,
  qrSchema,
  statsSchema,
  taskDetailSchema,
  taskListSchema,
  volunteerProfileSchema,
  type Apply,
  type BadgeCode,
  type CreateTask,
  type Login,
  type OrganizationStatus,
  type RecordAttendance,
  type RegisterOrganization,
  type RegisterVolunteer,
  type StatsPeriod,
  type TaskCategory,
  type UpdateOrganization,
  type UpdateTask,
  type UpdateVolunteer,
} from '@volunteer-hours/shared'
import { request } from './api.ts'

// 5.1 Authentication
export const authApi = {
  login: (body: Login) => request('/auth/login', { method: 'POST', body, schema: authResponseSchema }),
  registerVolunteer: (body: RegisterVolunteer) =>
    request('/auth/register/volunteer', { method: 'POST', body, schema: authResponseSchema }),
  registerOrganization: (body: RegisterOrganization) =>
    request('/auth/register/organization', { method: 'POST', body, schema: authResponseSchema }),
  me: () => request('/auth/me', { schema: meResponseSchema }),
}

// 5.2 Volunteer
export const volunteerApi = {
  me: () => request('/volunteers/me', { schema: volunteerProfileSchema }),
  update: (body: UpdateVolunteer) => request('/volunteers/me', { method: 'PATCH', body, schema: volunteerProfileSchema }),
  applications: () => request('/volunteers/me/applications', { schema: myApplicationListSchema }),
  badges: () => request('/volunteers/me/badges', { schema: badgeListSchema }),
  markBadgeSeen: (code: BadgeCode) => request(`/volunteers/me/badges/${code}/seen`, { method: 'POST' }),
  uploadPhoto: (file: File) => request('/volunteers/me/photo', { method: 'PUT', file, schema: fileUrlSchema }),
}

// 5.3 / 5.4 Organization
export const organizationApi = {
  me: () => request('/organizations/me', { schema: organizationSchema }),
  update: (body: UpdateOrganization) =>
    request('/organizations/me', { method: 'PATCH', body, schema: organizationSchema }),
  resubmit: () => request('/organizations/me/resubmit', { method: 'POST', schema: organizationSchema }),
  tasks: () => request('/organizations/me/tasks', { schema: organizationTaskListSchema }),
  uploadLicense: (file: File) => request('/organizations/me/license', { method: 'PUT', file }),
  uploadLogo: (file: File) => request('/organizations/me/logo', { method: 'PUT', file, schema: fileUrlSchema }),
  licenseUrl: (organizationId: string) =>
    request(`/organizations/${organizationId}/license`, { schema: fileUrlSchema }),
  stats: (period: StatsPeriod) => request('/organizations/me/stats', { query: { period }, schema: statsSchema }),
  analyze: (period: StatsPeriod) =>
    request('/organizations/me/stats/analysis', { method: 'POST', query: { period }, schema: analysisSchema }),
}

// 5.5 Tasks
export const taskApi = {
  list: (category?: TaskCategory) => request('/tasks', { query: { category }, schema: taskListSchema }),
  get: (id: string) => request(`/tasks/${id}`, { schema: taskDetailSchema }),
  create: (body: CreateTask) => request('/tasks', { method: 'POST', body, schema: taskDetailSchema }),
  update: (id: string, body: UpdateTask) => request(`/tasks/${id}`, { method: 'PATCH', body, schema: taskDetailSchema }),
  remove: (id: string) => request(`/tasks/${id}`, { method: 'DELETE' }),
  cancel: (id: string) => request(`/tasks/${id}/cancel`, { method: 'POST', schema: taskDetailSchema }),
  ask: (id: string, question: string) =>
    request(`/tasks/${id}/ask`, { method: 'POST', body: { question }, schema: askResponseSchema }),
}

// 5.6 Applications
export const applicationApi = {
  apply: (taskId: string, body: Apply) =>
    request(`/tasks/${taskId}/applications`, { method: 'POST', body, schema: applicationSchema }),
  forTask: (taskId: string) => request(`/tasks/${taskId}/applications`, { schema: applicantListSchema }),
  accept: (id: string) => request(`/applications/${id}/accept`, { method: 'POST', schema: applicationSchema }),
  reject: (id: string, reason?: string) =>
    request(`/applications/${id}/reject`, { method: 'POST', body: reason ? { reason } : {}, schema: applicationSchema }),
  withdraw: (id: string) => request(`/applications/${id}/withdraw`, { method: 'POST', schema: applicationSchema }),
}

// 5.7 Attendance
export const attendanceApi = {
  qr: (applicationId: string) => request(`/applications/${applicationId}/qr`, { schema: qrSchema }),
  record: (taskId: string, body: RecordAttendance) =>
    request(`/tasks/${taskId}/attendance`, { method: 'POST', body, schema: attendanceResultSchema }),
}

// 5.8 Admin
export const adminApi = {
  organizations: (status?: OrganizationStatus) =>
    request('/admin/organizations', { query: { status }, schema: adminOrganizationListSchema }),
  approve: (id: string) => request(`/admin/organizations/${id}/approve`, { method: 'POST', schema: organizationSchema }),
  reject: (id: string, reason: string) =>
    request(`/admin/organizations/${id}/reject`, { method: 'POST', body: { reason }, schema: organizationSchema }),
  suspend: (id: string, reason: string) =>
    request(`/admin/organizations/${id}/suspend`, { method: 'POST', body: { reason }, schema: organizationSchema }),
  reactivate: (id: string) =>
    request(`/admin/organizations/${id}/reactivate`, { method: 'POST', schema: organizationSchema }),
  tasks: () => request('/admin/tasks', { schema: adminTaskListSchema }),
  suspendTask: (id: string, reason: string) =>
    request(`/admin/tasks/${id}/suspend`, { method: 'POST', body: { reason }, schema: organizationTaskSchema }),
  reactivateTask: (id: string) =>
    request(`/admin/tasks/${id}/reactivate`, { method: 'POST', schema: organizationTaskSchema }),
}

// 5.9 Notifications
export const notificationApi = {
  list: () => request('/notifications', { schema: notificationListSchema }),
  read: (id: string) => request(`/notifications/${id}/read`, { method: 'POST' }),
  readAll: () => request('/notifications/read-all', { method: 'POST' }),
}
