import { api } from '@/lib/apiClient'

export interface Outlet {
  id: string
  name: string
  address: string
  phone: string
  timezone: string
  taxPercent: number
  serviceChargePercent: number
  isActive: boolean
  createdAt: string
  updatedAt: string
}

export interface OutletListResponse {
  data: Outlet[]
  meta: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

interface BackendOutlet {
  id: string
  name: string
  address: string | null
  phone: string | null
  timezone: string
  tax_percent: string | number
  service_charge_percent: string | number
  is_active: boolean
  created_at: string
}

function mapOutlet(outlet: BackendOutlet): Outlet {
  return {
    id: outlet.id,
    name: outlet.name,
    address: outlet.address ?? '',
    phone: outlet.phone ?? '',
    timezone: outlet.timezone,
    taxPercent: Number(outlet.tax_percent),
    serviceChargePercent: Number(outlet.service_charge_percent),
    isActive: outlet.is_active,
    createdAt: outlet.created_at,
    updatedAt: outlet.created_at,
  }
}

export interface UpdateOutletInput {
  name?: string
  address?: string
  phone?: string
  timezone?: string
  taxPercent?: number
  serviceChargePercent?: number
  isActive?: boolean
}

export async function fetchOutlets(params?: {
  page?: number
  limit?: number
  isActive?: boolean
  search?: string
}): Promise<OutletListResponse> {
  const result = await api.get<BackendOutlet[]>('/outlets', {
    params: {
      page: params?.page,
      limit: params?.limit,
      is_active: params?.isActive,
      search: params?.search,
    },
  })
  if (result.error) throw new Error(result.error.message)
  if (!result.pagination) throw new Error('Outlet response did not include pagination')
  return { data: result.data.map(mapOutlet), meta: result.pagination }
}

export async function fetchOutlet(id: string): Promise<Outlet> {
  // The backend requires an accessible X-Outlet-Id header for /outlets/:id.
  // Use the outlet being viewed so it also works when it is not the active one.
  const result = await api.get<{ outlet: BackendOutlet }>(`/outlets/${id}`, { outletId: id })
  if (result.error) throw new Error(result.error.message)
  return mapOutlet(result.data!.outlet)
}

export async function updateOutlet(id: string, data: UpdateOutletInput): Promise<Outlet> {
  const result = await api.patch<{ outlet: BackendOutlet }>(
    `/outlets/${id}`,
    {
      name: data.name,
      address: data.address,
      phone: data.phone,
      timezone: data.timezone,
      tax_percent: data.taxPercent,
      service_charge_percent: data.serviceChargePercent,
      is_active: data.isActive,
    },
    { outletId: id },
  )
  if (result.error) throw new Error(result.error.message)
  return mapOutlet(result.data!.outlet)
}

export async function deactivateOutlet(id: string): Promise<void> {
  const result = await api.patch(`/outlets/${id}/deactivate`, undefined, { outletId: id })
  if (result.error) throw new Error(result.error.message)
}

export async function reactivateOutlet(id: string): Promise<Outlet> {
  return updateOutlet(id, { isActive: true })
}

export async function createOutlet(data: Omit<UpdateOutletInput, 'isActive'> & { name: string; address: string }): Promise<Outlet> {
  const result = await api.post<{ outlet: BackendOutlet }>('/outlets', {
    name: data.name,
    address: data.address,
    phone: data.phone,
    timezone: data.timezone,
    tax_percent: data.taxPercent,
    service_charge_percent: data.serviceChargePercent,
  })
  if (result.error) throw new Error(result.error.message)
  return mapOutlet(result.data!.outlet)
}

export interface SetActiveOutletResponse {
  id: string
  organization_id: string
  name: string
  address: string | null
  phone: string | null
  timezone: string
  tax_percent: string
  service_charge_percent: string
  is_active: boolean
  created_at: string
}

export async function setActiveOutlet(outletId: string): Promise<SetActiveOutletResponse> {
  const result = await api.patch<{ outlet: SetActiveOutletResponse }>('/outlets/me/active-outlet', { outlet_id: outletId })
  if (result.error) throw new Error(result.error.message)
  return result.data!.outlet
}
