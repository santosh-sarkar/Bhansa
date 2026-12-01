import { api } from '@/lib/apiClient'
import { useAuthStore } from '@/store/authStore'

export type OrderItemStatus = 'placed' | 'preparing' | 'ready' | 'served' | 'cancelled'

export interface KitchenOrderItem {
  id: string
  name: string
  quantity: number
  status: OrderItemStatus
  options: unknown
  notes: string | null
}

export interface KitchenOrder {
  id: string
  orderNumber: number
  status: string
  tableLabel: string
  tableId: string | null
  createdAt: string
  items: KitchenOrderItem[]
}

export interface KitchenBoardResponse {
  orders: KitchenOrder[]
}

export interface UpdateItemStatusInput {
  status: OrderItemStatus
}

export interface UpdateItemStatusResponse {
  item: {
    id: string
    menuItemId: string
    itemName: string
    quantity: number
    status: OrderItemStatus
    orderId: string
  }
  previousStatus: OrderItemStatus
}

export interface ToggleItemAvailabilityInput {
  isActive: boolean
}

export interface ToggleItemAvailabilityResponse {
  item: {
    id: string
    isActive: boolean
  }
}

export async function fetchKitchenBoard(): Promise<KitchenBoardResponse> {
  const outletId = useAuthStore.getState().getCurrentOutletId()
  const result = await api.get<{ orders: Array<{
    id: string
    order_number: number
    status: string
    table_label?: string | null
    table_id: string | null
    created_at: string
    items: Array<{ id: string; item_name?: string; name?: string; quantity: number; status: OrderItemStatus; options: unknown; notes: string | null }>
  }> }>('/orders/kitchen/board', { params: { outlet_id: outletId ?? undefined } })
  if (result.error) throw new Error(result.error.message)
  return {
    orders: result.data!.orders.map((order) => ({
      id: order.id,
      orderNumber: order.order_number,
      status: order.status,
      tableLabel: order.table_label ?? '',
      tableId: order.table_id,
      createdAt: order.created_at,
      items: order.items.map((item) => ({
        id: item.id,
        name: item.name ?? item.item_name ?? '',
        quantity: item.quantity,
        status: item.status,
        options: item.options,
        notes: item.notes,
      })),
    })),
  }
}

export async function updateOrderItemStatus(itemId: string, data: UpdateItemStatusInput): Promise<UpdateItemStatusResponse> {
  const result = await api.patch<UpdateItemStatusResponse>(`/orders/items/${itemId}/status`, data)
  if (result.error) throw new Error(result.error.message)
  return result.data!
}

export async function toggleMenuItemAvailability(itemId: string, data: ToggleItemAvailabilityInput): Promise<ToggleItemAvailabilityResponse> {
  const outletId = useAuthStore.getState().getCurrentOutletId()
  if (!outletId) throw new Error('Select an outlet before changing item availability')
  const result = await api.patch<ToggleItemAvailabilityResponse>(`/menu/items/${itemId}/availability`, {
    outlet_id: outletId,
    is_available: data.isActive,
  })
  if (result.error) throw new Error(result.error.message)
  return result.data!
}
