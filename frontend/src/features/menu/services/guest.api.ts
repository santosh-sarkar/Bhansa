import { api } from '@/lib/apiClient'

export interface GuestMenuResponse {
  table: {
    id: string
    label: string
    seats: number
    qrToken: string
  }
  outlet: {
    id: string
    name: string
    taxPercent: number
    serviceChargePercent: number
  }
  organization: {
    id: string
    name: string
  }
  categories: Array<{
    id: string
    name: string
    displayOrder: number
    items: Array<{
      id: string
      name: string
      description: string | null
      price: number
      imageUrl: string | null
      isVegetarian: boolean
      displayOrder: number
      options: Array<{
        id: string
        name: string
        kind: 'variant' | 'addon'
        priceDelta: number
        isActive: boolean
        displayOrder: number
      }>
    }>
  }>
}

export interface GuestSessionResponse {
  id: string
  tableId: string
  tableLabel: string
  outlet: {
    id: string
    name: string
    taxPercent: number
    serviceChargePercent: number
  }
  orders: Array<{
    id: string
    orderNumber: number
    status: string
    subtotal: number
    taxAmount: number
    serviceChargeAmount: number
    totalAmount: number
    items: Array<{
      id: string
      menuItemId: string
      menuItemName: string
      quantity: number
      unitPrice: number
      totalPrice: number
      options: Array<{
        id: string
        name: string
        kind: 'variant' | 'addon'
        priceDelta: number
      }>
    }>
    createdAt: string
  }>
  sessionStatus: string
}

export interface CreateOrderInput {
  items: Array<{
    menuItemId: string
    quantity: number
    options: Array<{ optionId: string; quantity: number }>
  }>
}

export interface OrderResponse {
  id: string
  orderNumber: number
  status: string
  subtotal: number
  taxAmount: number
  serviceChargeAmount: number
  totalAmount: number
  items: Array<{
    id: string
    menuItemId: string
    menuItemName: string
    quantity: number
    unitPrice: number
    totalPrice: number
    options: Array<{
      id: string
      name: string
      kind: 'variant' | 'addon'
      priceDelta: number
    }>
  }>
  createdAt: string
}

// ===== Raw backend response types (snake_case) =====

interface RawMenuOption {
  id: string
  kind: string
  name: string
  price_delta: string
  is_active: boolean
}

interface RawMenuItem {
  id: string
  name: string
  description: string | null
  base_price: string
  is_veg: boolean | null
  is_active: boolean
  image_url: string | null
  override_price: string | null
  is_available: boolean
  options: RawMenuOption[]
}

interface RawMenuCategory {
  id: string
  name: string
  sort_order: number
  items: RawMenuItem[]
}

interface RawMenuResponse {
  table: {
    id: string
    label: string
    seats: number | null
    qr_token: string
    status: string
    is_active: boolean
  }
  outlet: {
    id: string
    name: string
    timezone: string
    tax_percent: string
    service_charge_percent: string
  }
  organization: {
    id: string
    name: string
  } | undefined
  effective_menu: {
    categories: RawMenuCategory[]
  }
}

interface RawStartSessionResponse {
  session: {
    id: string
    outlet_id: string
    table_id: string
    status: string
    opened_at: string
  }
  table: {
    id: string
    label: string
    seats: number | null
  }
  outlet: {
    id: string
    name: string
  }
}

interface RawOrderItemOption {
  optionId?: string
  id?: string
  name?: string
  kind?: string
  priceDelta?: string | number
  quantity?: number
}

interface RawOrderItem {
  id: string
  menu_item_id: string
  name: string
  quantity: number
  unit_price: string
  total_price: string
  status: string
  options?: RawOrderItemOption[]
}

interface RawOrder {
  id: string
  order_number: number
  status: string
  subtotal: string
  tax_amount: string
  discount_amount: string
  total: string
  created_at: string
  items: RawOrderItem[]
}

interface RawCurrentSessionResponse {
  session: {
    id: string
    outlet_id: string
    table_id: string
    status: string
    opened_at: string
  }
  table: {
    id: string
    label: string
    seats: number | null
  }
  outlet: {
    id: string
    name: string
    tax_percent: string
    service_charge_percent: string
  }
  orders: RawOrder[]
}

interface RawPlaceOrderResponse {
  order: RawOrder
  session: {
    id: string
    table_id: string
    outlet_id: string
  }
}

// ===== Mappers =====

function mapOptionKind(kind: string | undefined): 'variant' | 'addon' {
  return kind === 'variant' ? 'variant' : 'addon'
}

function mapMenu(response: RawMenuResponse): GuestMenuResponse {
  return {
    table: {
      id: response.table.id,
      label: response.table.label,
      seats: response.table.seats ?? 0,
      qrToken: response.table.qr_token,
    },
    outlet: {
      id: response.outlet.id,
      name: response.outlet.name,
      taxPercent: Number(response.outlet.tax_percent),
      serviceChargePercent: Number(response.outlet.service_charge_percent),
    },
    organization: {
      id: response.organization?.id ?? response.outlet.id,
      name: response.organization?.name ?? response.outlet.name,
    },
    categories: response.effective_menu.categories.map((category) => ({
      id: category.id,
      name: category.name,
      displayOrder: category.sort_order,
      items: category.items.map((item, itemIndex) => ({
        id: item.id,
        name: item.name,
        description: item.description,
        price: Number(item.override_price ?? item.base_price),
        imageUrl: item.image_url,
        isVegetarian: item.is_veg ?? false,
        displayOrder: itemIndex,
        options: (item.options ?? []).map((option, optionIndex) => ({
          id: option.id,
          name: option.name,
          kind: mapOptionKind(option.kind),
          priceDelta: Number(option.price_delta),
          isActive: option.is_active,
          displayOrder: optionIndex,
        })),
      })),
    })),
  }
}

function mapOrderItemOptions(options: RawOrderItemOption[] | undefined) {
  return (options ?? []).map((option, index) => ({
    id: option.optionId ?? option.id ?? String(index),
    name: option.name ?? 'Option',
    kind: mapOptionKind(option.kind),
    priceDelta: Number(option.priceDelta ?? 0),
  }))
}

function mapOrder(order: RawOrder): OrderResponse {
  return {
    id: order.id,
    orderNumber: order.order_number,
    status: order.status,
    subtotal: Number(order.subtotal),
    taxAmount: Number(order.tax_amount),
    serviceChargeAmount: 0,
    totalAmount: Number(order.total),
    items: order.items.map((item) => ({
      id: item.id,
      menuItemId: item.menu_item_id,
      menuItemName: item.name,
      quantity: item.quantity,
      unitPrice: Number(item.unit_price),
      totalPrice: Number(item.total_price),
      options: mapOrderItemOptions(item.options),
    })),
    createdAt: order.created_at,
  }
}

function mapSession(response: RawCurrentSessionResponse): GuestSessionResponse {
  return {
    id: response.session.id,
    tableId: response.table.id,
    tableLabel: response.table.label,
    outlet: {
      id: response.outlet.id,
      name: response.outlet.name,
      taxPercent: Number(response.outlet.tax_percent),
      serviceChargePercent: Number(response.outlet.service_charge_percent),
    },
    orders: response.orders.map(mapOrder),
    sessionStatus: response.session.status,
  }
}

function mapStartSession(response: RawStartSessionResponse): GuestSessionResponse {
  return {
    id: response.session.id,
    tableId: response.session.table_id,
    tableLabel: response.table.label,
    outlet: {
      id: response.outlet.id,
      name: response.outlet.name,
      taxPercent: 0,
      serviceChargePercent: 0,
    },
    orders: [],
    sessionStatus: response.session.status,
  }
}

// ===== API functions =====

export async function fetchGuestMenu(qrToken: string): Promise<GuestMenuResponse> {
  const result = await api.get<RawMenuResponse>(`/public/tables/${qrToken}`)
  if (result.error) throw new Error(result.error.message)
  return mapMenu(result.data!)
}

export async function createGuestSession(qrToken: string): Promise<GuestSessionResponse> {
  const result = await api.post<RawStartSessionResponse>('/public/sessions', { qrToken })
  if (result.error) throw new Error(result.error.message)

  // The start endpoint returns only the session/table/outlet. Fetch the full
  // current session so tax/service charge and existing orders are available.
  const current = await api.get<RawCurrentSessionResponse>('/public/sessions/current')
  if (!current.error && current.data) {
    return mapSession(current.data)
  }

  return mapStartSession(result.data!)
}

export async function fetchCurrentSession(): Promise<GuestSessionResponse> {
  const result = await api.get<RawCurrentSessionResponse>('/public/sessions/current')
  if (result.error) throw new Error(result.error.message)
  return mapSession(result.data!)
}

export async function placeGuestOrder(data: CreateOrderInput): Promise<OrderResponse> {
  const result = await api.post<RawPlaceOrderResponse>('/public/orders', {
    ...data,
    idempotencyKey: crypto.randomUUID(),
  })
  if (result.error) throw new Error(result.error.message)
  return mapOrder(result.data!.order)
}

export async function fetchGuestOrder(orderId: string): Promise<OrderResponse> {
  const result = await api.get<{ order: RawOrder }>(`/public/orders/${orderId}`)
  if (result.error) throw new Error(result.error.message)
  return mapOrder(result.data!.order)
}

export async function requestBill(): Promise<void> {
  const result = await api.post('/public/sessions/current/bill-request', {})
  if (result.error) throw new Error(result.error.message)
}
