import { api, type ApiResult } from '@/lib/apiClient'

async function unwrap<T>(promise: Promise<ApiResult<T>>): Promise<T> {
  const result = await promise
  if (result.error) throw new Error(result.error.message)
  return result.data
}

export interface SubscriptionPlan {
  id: string
  code: string
  name: string
  price_monthly: string
  currency: string
  max_outlets: number
  max_staff: number | null
  max_menu_items: number | null
  multi_outlet_enabled: boolean
  features: Record<string, unknown>
}

export type PublicSubscriptionPlan = SubscriptionPlan

export async function fetchPublicSubscriptionPlans(): Promise<PublicSubscriptionPlan[]> {
  const result = await unwrap(api.get<{ plans: PublicSubscriptionPlan[] }>('/public/plans'))
  return result.plans
}

export interface SubscriptionUsage {
  outlets: { current: number; limit: number }
  staff: { current: number; limit: number | null }
  menu_items: { current: number; limit: number | null }
}

export interface SubscriptionDetail {
  id: string
  status: 'trialing' | 'active' | 'grace' | 'suspended' | 'cancelled'
  plan: SubscriptionPlan
  trial_ends_at: string | null
  grace_ends_at: string | null
  current_period_end: string | null
  max_outlets_override: number | null
  max_staff_override: number | null
  max_menu_items_override: number | null
  usage: SubscriptionUsage
}

export async function fetchSubscription(): Promise<SubscriptionDetail> {
  const result = await unwrap(api.get<{ subscription: SubscriptionDetail }>('/plans/subscription'))
  return result.subscription
}

export interface CustomPlanRequestInput {
  contact_name: string
  contact_email: string
  outlet_count?: number
  message?: string
}

export interface CustomPlanRequestResponse {
  id: string
  contact_name: string
  contact_email: string
  outlet_count: number | null
  message: string | null
  handled: boolean
  created_at: string
}

export async function submitCustomPlanRequest(data: CustomPlanRequestInput): Promise<CustomPlanRequestResponse> {
  const result = await unwrap(api.post<{ lead: CustomPlanRequestResponse }>('/plans/subscription/custom-plan-request', data))
  return result.lead
}

export interface SubscriptionEsewaInitiateInput {
  plan_id?: string
  period_months: number
}

export interface SubscriptionEsewaInitiateResult {
  form_url: string
  form_fields: Record<string, string>
}

export async function initiateSubscriptionEsewa(data: SubscriptionEsewaInitiateInput): Promise<SubscriptionEsewaInitiateResult> {
  return unwrap(api.post<SubscriptionEsewaInitiateResult>('/subscription/payments/esewa/initiate', data))
}

export interface SubscriptionEsewaVerifyResult {
  payment_id: string
  subscription_id: string
  payment_status: string
  subscription_status: string
  verified: boolean
}

export async function verifySubscriptionEsewa(data: { data: string }): Promise<SubscriptionEsewaVerifyResult> {
  return unwrap(api.post<SubscriptionEsewaVerifyResult>('/subscription/payments/esewa/verify', data))
}

export interface SubscriptionPaymentListResponse {
  id: string
  subscription_id: string
  plan_name: string | null
  amount: string
  reference: string
  status: 'pending' | 'paid' | 'failed' | 'cancelled'
  period_months: number
  provider: string
  provider_ref: string | null
  raw_callback: unknown | null
  paid_at: string | null
  created_at: string
}

interface Pagination {
  page: number
  limit: number
  total: number
  totalPages: number
}

export async function fetchSubscriptionPayments(params?: {
  page?: number
  limit?: number
}): Promise<{ data: SubscriptionPaymentListResponse[]; pagination: Pagination }> {
  const searchParams = new URLSearchParams()
  if (params?.page) searchParams.set('page', String(params.page))
  if (params?.limit) searchParams.set('limit', String(params.limit))
  const query = searchParams.toString()
  const result = await api.get<SubscriptionPaymentListResponse[]>(`/subscription/payments${query ? `?${query}` : ''}`)
  if (result.error) throw new Error(result.error.message)
  if (!result.pagination) throw new Error('Subscription payment response did not include pagination')
  return { data: result.data, pagination: result.pagination }
}
