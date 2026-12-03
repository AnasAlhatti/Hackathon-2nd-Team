/**
 * React Query keys and hooks over lib/endpoints.ts.
 * After any successful mutation all queries are invalidated, so every screen
 * (volunteer, organization, admin) stays consistent.
 */
import type { OrganizationStatus, StatsPeriod, TaskCategory } from '@volunteer-hours/shared'
import { useMutation, useQuery, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { useToast } from '../components/ui/Toast.tsx'
import { errorMessage } from './errors.ts'
import {
  adminApi,
  applicationApi,
  attendanceApi,
  notificationApi,
  organizationApi,
  taskApi,
  volunteerApi,
} from './endpoints.ts'

export const qk = {
  tasks: (category?: TaskCategory) => ['tasks', category ?? 'all'] as const,
  task: (id: string) => ['task', id] as const,
  volunteer: ['volunteer'] as const,
  myApplications: ['my-applications'] as const,
  badges: ['badges'] as const,
  organization: ['organization'] as const,
  orgTasks: ['org-tasks'] as const,
  applicants: (taskId: string) => ['applicants', taskId] as const,
  qr: (applicationId: string) => ['qr', applicationId] as const,
  stats: (period: StatsPeriod) => ['stats', period] as const,
  adminOrgs: (status?: OrganizationStatus) => ['admin-orgs', status ?? 'all'] as const,
  adminTasks: ['admin-tasks'] as const,
  notifications: ['notifications'] as const,
}

export const useTasks = (category?: TaskCategory) => useQuery({ queryKey: qk.tasks(category), queryFn: () => taskApi.list(category) })
export const useTask = (id: string) => useQuery({ queryKey: qk.task(id), queryFn: () => taskApi.get(id), enabled: Boolean(id) })
export const useVolunteerProfile = (enabled = true) => useQuery({ queryKey: qk.volunteer, queryFn: volunteerApi.me, enabled })
export const useMyApplications = (enabled = true) =>
  useQuery({ queryKey: qk.myApplications, queryFn: volunteerApi.applications, enabled })
export const useBadges = () => useQuery({ queryKey: qk.badges, queryFn: volunteerApi.badges })
export const useOrganization = (enabled = true) => useQuery({ queryKey: qk.organization, queryFn: organizationApi.me, enabled })
export const useOrgTasks = () => useQuery({ queryKey: qk.orgTasks, queryFn: organizationApi.tasks })
export const useApplicants = (taskId: string) =>
  useQuery({ queryKey: qk.applicants(taskId), queryFn: () => applicationApi.forTask(taskId) })
export const useQr = (applicationId: string) =>
  useQuery({ queryKey: qk.qr(applicationId), queryFn: () => attendanceApi.qr(applicationId), staleTime: Infinity })
export const useStats = (period: StatsPeriod) => useQuery({ queryKey: qk.stats(period), queryFn: () => organizationApi.stats(period) })
export const useAdminOrganizations = (status?: OrganizationStatus) =>
  useQuery({ queryKey: qk.adminOrgs(status), queryFn: () => adminApi.organizations(status) })
export const useAdminTasks = () => useQuery({ queryKey: qk.adminTasks, queryFn: adminApi.tasks })
export const useNotifications = (enabled: boolean) =>
  useQuery({ queryKey: qk.notifications, queryFn: notificationApi.list, enabled, refetchInterval: 30_000 })

export function invalidateAll(client: QueryClient) {
  return client.invalidateQueries({ predicate: (q) => q.queryKey[0] !== 'qr' })
}

/**
 * Mutation with app-wide defaults: refresh every query on success,
 * show a toast on success (if `success` given) and on error.
 */
export function useAction<TArgs, TResult>(
  fn: (args: TArgs) => Promise<TResult>,
  options: { success?: string | ((result: TResult) => string); silentError?: boolean; onSuccess?: (result: TResult) => void } = {},
) {
  const client = useQueryClient()
  const toast = useToast()
  return useMutation({
    mutationFn: fn,
    onSuccess: async (result) => {
      await invalidateAll(client)
      if (options.success) toast.show('success', typeof options.success === 'function' ? options.success(result) : options.success)
      options.onSuccess?.(result)
    },
    onError: (error) => {
      if (!options.silentError) toast.show('error', errorMessage(error))
    },
  })
}
