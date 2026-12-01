import { api, apiClient } from '@/lib/apiClient'

export type OrderStatus = 'pending_confirmation' | 'placed' | 'preparing' | 'ready' | 'served' | 'completed' | 'cancelled'

export interface OrderListItem {
  id: string
  orderNumber: number
  orderType: string
  status: OrderStatus
  tableId: string | null
  tableLabel: string | null
  sessionId: string | null
  subtotal: string
  taxAmount: string
  discountAmount: string
  totalAmount: string
  createdAt: string
  updatedAt: string
}

export interface OrderListResponse {
  data: OrderListItem[]
  meta: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export interface OrderItemOption {
  id: string
  name: string
  kind: 'variant' | 'addon'
  priceDelta: number
  quantity: number
}

export interface OrderItem {
  id: string
  menuItemId: string
  menuItemName: string
  quantity: number
  unitPrice: string
  lineTotal: string
  status: OrderStatus
  options: OrderItemOption[]
  notes: string | null
}

export interface OrderDetail {
  id: string
  orderNumber: number
  orderType: string
  status: OrderStatus
  tableId: string | null
  tableLabel: string | null
  sessionId: string | null
  subtotal: string
  taxAmount: string
  discountAmount: string
  totalAmount: string
  notes: string | null
  createdAt: string
  updatedAt: string
  confirmedAt: string | null
  confirmedBy: string | null
  items: OrderItem[]
}

export interface ListOrdersParams {
  page?: number
  limit?: number
  status?: OrderStatus
  tableId?: string
  dateFrom?: string
  dateTo?: string
  sessionId?: string
}

export interface CreateStaffOrderInput {
  tableId: string
  items: Array<{
    menuItemId: string
    quantity: number
    options?: Array<{ optionId: string; quantity: number }>
    notes?: string
  }>
  notes?: string
}

export interface CreateStaffOrderResponse {
  id: string
  orderNumber: number
  status: OrderStatus
  subtotal: string
  taxAmount: string
  discountAmount: string
  total: string
  createdAt: string
  items: Array<{
    id: string
    menuItemId: string
    name: string
    quantity: number
    unitPrice: string
    lineTotal: string
    status: OrderStatus
    options: unknown
    notes: string | null
  }>
}

export interface ConfirmOrderResponse {
  order: { id: string; status: OrderStatus }
  previousStatus: OrderStatus
}

export interface RejectOrderInput {
  reason: string
}

export interface RejectOrderResponse {
  order: { id: string; status: OrderStatus }
  previousStatus: OrderStatus
}

export interface UpdateOrderStatusInput {
  status: OrderStatus
  reason?: string
}

export interface UpdateOrderStatusResponse {
  order: { id: string; status: OrderStatus }
  previousStatus: OrderStatus
}

export interface CancelOrderInput {
  reason: string
}

export interface CancelOrderResponse {
  order: { id: string; status: OrderStatus }
  previousStatus: OrderStatus
}

export interface UpdateOrderItemStatusInput {
  status: 'placed' | 'preparing' | 'ready' | 'served' | 'cancelled'
}

export interface UpdateOrderItemStatusResponse {
  item: {
    id: string
    menuItemId: string
    itemName: string
    quantity: number
    status: OrderStatus
    orderId: string
  }
  previousStatus: OrderStatus
}

export async function fetchOrders(params?: ListOrdersParams): Promise<OrderListResponse> {
  const searchParams = new URLSearchParams()
  if (params?.page) searchParams.set('page', params.page.toString())
  if (params?.limit) searchParams.set('limit', params.limit.toString())
  if (params?.status) searchParams.set('status', params.status)
  if (params?.tableId) searchParams.set('table_id', params.tableId)
  if (params?.dateFrom) searchParams.set('date_from', params.dateFrom)
  if (params?.dateTo) searchParams.set('date_to', params.dateTo)
  if (params?.sessionId) searchParams.set('session_id', params.sessionId)

  const result = await api.get<Array<Record<string, unknown>>>(`/orders?${searchParams.toString()}`)
  if (result.error) throw new Error(result.error.message)
  if (!result.pagination) throw new Error('Order response did not include pagination')
  return {
    data: result.data.map((row) => ({
      id: String(row.id),
      orderNumber: Number(row.order_number),
      orderType: String(row.order_type),
      status: row.status as OrderStatus,
      tableId: row.table_id == null ? null : String(row.table_id),
      tableLabel: row.table_label == null ? null : String(row.table_label),
      sessionId: row.session_id == null ? null : String(row.session_id),
      subtotal: String(row.subtotal),
      taxAmount: String(row.tax_amount),
      discountAmount: String(row.discount_amount),
      totalAmount: String(row.total),
      createdAt: String(row.created_at),
      updatedAt: String(row.updated_at ?? row.created_at),
    })),
    meta: result.pagination,
  }
}

export async function fetchOrder(orderId: string): Promise<OrderDetail> {
  const result = await api.get<Record<string, unknown>>(`/orders/${orderId}`)
  if (result.error) throw new Error(result.error.message)
  const row = result.data!
  return {
    id: String(row.id),
    orderNumber: Number(row.order_number),
    orderType: String(row.order_type),
    status: row.status as OrderStatus,
    tableId: row.table_id == null ? null : String(row.table_id),
    tableLabel: row.table_label == null ? null : String(row.table_label),
    sessionId: row.session_id == null ? null : String(row.session_id),
    subtotal: String(row.subtotal),
    taxAmount: String(row.tax_amount),
    discountAmount: String(row.discount_amount),
    totalAmount: String(row.total),
    notes: row.notes == null ? null : String(row.notes),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at ?? row.created_at),
    confirmedAt: row.confirmed_at == null ? null : String(row.confirmed_at),
    confirmedBy: row.confirmed_by == null ? null : String(row.confirmed_by),
    items: Array.isArray(row.items) ? row.items.map((value) => {
      const item = value as Record<string, unknown>
      return {
        id: String(item.id),
        menuItemId: String(item.menu_item_id),
        menuItemName: String(item.item_name),
        quantity: Number(item.quantity),
        unitPrice: String(item.unit_price),
        lineTotal: String(item.line_total),
        status: item.status as OrderStatus,
        options: Array.isArray(item.options) ? item.options as OrderItemOption[] : [],
        notes: item.notes == null ? null : String(item.notes),
      }
    }) : [],
  }
}

export async function createStaffOrder(data: CreateStaffOrderInput): Promise<CreateStaffOrderResponse> {
  const result = await api.post<{ order: CreateStaffOrderResponse }>('/orders', {
    table_id: data.tableId,
    items: data.items,
    ...(data.notes ? { notes: data.notes } : {}),
  })
  if (result.error) throw new Error(result.error.message)
  return result.data!.order
}

export async function confirmOrder(orderId: string): Promise<ConfirmOrderResponse> {
  const result = await api.patch<ConfirmOrderResponse>(`/orders/${orderId}/confirm`)
  if (result.error) throw new Error(result.error.message)
  return result.data!
}

export async function rejectOrder(orderId: string, data: RejectOrderInput): Promise<RejectOrderResponse> {
  const result = await api.patch<RejectOrderResponse>(`/orders/${orderId}/reject`, data)
  if (result.error) throw new Error(result.error.message)
  return result.data!
}

export async function updateOrderStatus(orderId: string, data: UpdateOrderStatusInput): Promise<UpdateOrderStatusResponse> {
  const result = await api.patch<UpdateOrderStatusResponse>(`/orders/${orderId}/status`, data)
  if (result.error) throw new Error(result.error.message)
  return result.data!
}

export async function cancelOrder(orderId: string, data: CancelOrderInput): Promise<CancelOrderResponse> {
  const result = await apiClient<CancelOrderResponse>(`/orders/${orderId}`, {
    method: 'DELETE',
    body: JSON.stringify(data),
  })
  if (result.error) throw new Error(result.error.message)
  return result.data!
}

export async function updateOrderItemStatus(itemId: string, data: UpdateOrderItemStatusInput): Promise<UpdateOrderItemStatusResponse> {
  const result = await api.patch<UpdateOrderItemStatusResponse>(`/orders/items/${itemId}/status`, data)
  if (result.error) throw new Error(result.error.message)
  return result.data!
}
