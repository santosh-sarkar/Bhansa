import { api, type ApiResult } from '@/lib/apiClient'

async function unwrap<T>(promise: Promise<ApiResult<T>>): Promise<T> {
  const result = await promise
  if (result.error) throw new Error(result.error.message)
  return result.data
}

export interface SuperAdminUnreadCountResponse {
  count: number
}

export async function fetchSuperAdminUnreadCount(): Promise<SuperAdminUnreadCountResponse> {
  return unwrap(api.get<SuperAdminUnreadCountResponse>('/super-admin/notifications/unread-count'))
}
