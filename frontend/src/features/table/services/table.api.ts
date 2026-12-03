import { api } from '@/lib/apiClient'
import { tokenStore } from '@/lib/tokenStore'

export interface Table {
  id: string
  label: string
  seats: number
  qrToken: string
  status: 'free' | 'occupied' | 'needs_bill'
  isActive: boolean
  createdAt?: string
  updatedAt?: string
}

interface BackendTable {
  id: string
  outlet_id: string
  label: string
  seats: number | null
  qr_token: string
  status: Table['status']
  is_active: boolean
}

function mapTable(table: BackendTable): Table {
  return {
    id: table.id,
    label: table.label,
    seats: table.seats ?? 0,
    qrToken: table.qr_token,
    status: table.status,
    isActive: table.is_active,
  }
}

export interface TableListResponse {
  data: Table[]
  meta: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export interface CreateTableInput {
  label: string
  seats: number
}

export interface UpdateTableInput {
  label?: string
  seats?: number
  isActive?: boolean
}

export async function fetchTables(outletId: string, params?: {
  page?: number
  limit?: number
  isActive?: boolean
  search?: string
}): Promise<TableListResponse> {
  const result = await api.get<BackendTable[]>(`/outlets/${outletId}/tables`, {
    params: {
      page: params?.page,
      limit: params?.limit,
      is_active: params?.isActive,
      search: params?.search,
    },
  })
  if (result.error) throw new Error(result.error.message)
  if (!result.pagination) throw new Error('Table response did not include pagination')
  return { data: result.data.map(mapTable), meta: result.pagination }
}

export async function fetchTable(outletId: string, id: string): Promise<Table> {
  const result = await api.get<{ table: BackendTable }>(`/outlets/${outletId}/tables/${id}`)
  if (result.error) throw new Error(result.error.message)
  return mapTable(result.data!.table)
}

export async function createTable(outletId: string, data: CreateTableInput): Promise<Table> {
  const result = await api.post<{ table: BackendTable }>(`/outlets/${outletId}/tables`, data)
  if (result.error) throw new Error(result.error.message)
  return mapTable(result.data!.table)
}

export async function updateTable(outletId: string, id: string, data: UpdateTableInput): Promise<Table> {
  const result = await api.patch<{ table: BackendTable }>(`/outlets/${outletId}/tables/${id}`, {
    label: data.label,
    seats: data.seats,
    is_active: data.isActive,
  })
  if (result.error) throw new Error(result.error.message)
  return mapTable(result.data!.table)
}

export async function deactivateTable(outletId: string, id: string): Promise<void> {
  const result = await api.delete(`/outlets/${outletId}/tables/${id}`)
  if (result.error) throw new Error(result.error.message)
}

export async function regenerateQr(outletId: string, id: string): Promise<{ qrToken: string }> {
  const result = await api.post<{ table: BackendTable }>(`/outlets/${outletId}/tables/${id}/regenerate-qr`)
  if (result.error) throw new Error(result.error.message)
  return { qrToken: result.data!.table.qr_token }
}

export async function fetchQrImage(outletId: string, id: string): Promise<Blob> {
  const accessToken = tokenStore.accessToken
  const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/outlets/${outletId}/tables/${id}/qr`, {
    credentials: 'include',
    headers: {
      'X-Outlet-Id': outletId,
      ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
    },
  })
  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.error?.message ?? 'Failed to fetch QR code')
  }
  return response.blob()
}
