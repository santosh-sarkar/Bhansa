import { api } from '@/lib/apiClient'
import type { PaginationMeta } from '@/lib/apiClient'

export interface Category {
  id: string
  name: string
  description?: string | null
  displayOrder: number
  isActive: boolean
  createdAt?: string
  updatedAt?: string
}

export interface CategoryListResponse {
  data: Category[]
  meta: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export interface CreateCategoryInput {
  name: string
  description?: string
  displayOrder?: number
}

export interface UpdateCategoryInput {
  name?: string
  description?: string
  displayOrder?: number
  isActive?: boolean
}

export interface MenuItem {
  id: string
  categoryId: string
  categoryName: string
  name: string
  description: string | null
  price: number
  imageUrl: string | null
  isVegetarian: boolean
  isActive: boolean
  displayOrder: number
  options: MenuItemOption[]
  outletOverrides: MenuItemOutletOverride[]
  createdAt: string
  updatedAt: string
}

export interface MenuItemListResponse {
  data: MenuItem[]
  meta: {
    page: number
    limit: number
    total: number
    totalPages: number
  }
}

export interface MenuItemOption {
  id: string
  menuItemId: string
  name: string
  kind: 'variant' | 'addon'
  priceDelta: number
  isActive: boolean
  displayOrder: number
}

export interface MenuItemOutletOverride {
  id: string
  menuItemId: string
  outletId: string
  outletName: string
  priceOverride: number | null
  isAvailable: boolean | null
  autoUnavailable: boolean | null
  displayOrder: number
}

interface BackendCategory {
  id: string
  name: string
  sort_order: number
  is_active: boolean
  _count?: { menuItems: number }
}

interface BackendMenuItem {
  id: string
  category_id: string
  category?: { name: string }
  name: string
  description: string | null
  image_url: string | null
  base_price: string | number
  is_veg: boolean | null
  is_active: boolean
  sort_order: number
  options?: Array<Record<string, unknown>>
  outletOverrides?: Array<Record<string, unknown>>
}

function mapCategory(category: BackendCategory): Category {
  return {
    id: category.id,
    name: category.name,
    description: null,
    displayOrder: category.sort_order,
    isActive: category.is_active,
  }
}

function mapOption(option: Record<string, unknown>): MenuItemOption {
  return {
    id: String(option.id),
    menuItemId: String(option.menu_item_id ?? option.menuItemId ?? ''),
    name: String(option.name),
    kind: option.kind as MenuItemOption['kind'],
    priceDelta: Number(option.price_delta ?? option.priceDelta ?? 0),
    isActive: Boolean(option.is_active ?? option.isActive),
    displayOrder: Number(option.sort_order ?? option.displayOrder ?? 0),
  }
}

function mapMenuItem(item: BackendMenuItem): MenuItem {
  return {
    id: item.id,
    categoryId: item.category_id,
    categoryName: item.category?.name ?? '',
    name: item.name,
    description: item.description,
    price: Number(item.base_price),
    imageUrl: item.image_url,
    isVegetarian: item.is_veg ?? false,
    isActive: item.is_active,
    displayOrder: item.sort_order,
    options: (item.options ?? []).map(mapOption),
    outletOverrides: (item.outletOverrides ?? []).map((override) => ({
      id: `${String(override.menu_item_id)}:${String(override.outlet_id)}`,
      menuItemId: String(override.menu_item_id),
      outletId: String(override.outlet_id),
      outletName: String((override.outlet as { name?: string } | undefined)?.name ?? ''),
      priceOverride: override.price_override == null ? null : Number(override.price_override),
      isAvailable: Boolean(override.is_available),
      autoUnavailable: Boolean(override.auto_unavailable),
      displayOrder: 0,
    })),
    createdAt: '',
    updatedAt: '',
  }
}

export interface CreateMenuItemInput {
  categoryId: string
  name: string
  description?: string
  price: number
  imageUrl?: string
  isVegetarian?: boolean
  displayOrder?: number
}

export interface UpdateMenuItemInput {
  categoryId?: string
  name?: string
  description?: string
  price?: number
  imageUrl?: string
  isVegetarian?: boolean
  isActive?: boolean
  displayOrder?: number
}

export interface CreateOptionInput {
  name: string
  kind: 'variant' | 'addon'
  priceDelta: number
}

export interface UpdateOptionInput {
  name?: string
  kind?: 'variant' | 'addon'
  priceDelta?: number
  isActive?: boolean
}

export interface OutletOverrideInput {
  outletId: string
  priceOverride?: number | null
  isAvailable?: boolean | null
  autoUnavailable?: boolean | null
}

export interface BulkOutletOverridesInput {
  overrides: OutletOverrideInput[]
}

export async function fetchCategories(params?: {
  page?: number
  limit?: number
  isActive?: boolean
  search?: string
}): Promise<CategoryListResponse> {
  const result = await api.get<BackendCategory[]>('/menu/categories', {
    params: { page: params?.page, limit: params?.limit, is_active: params?.isActive, search: params?.search },
  })
  if (result.error) throw new Error(result.error.message)
  if (!result.pagination) throw new Error('Category response did not include pagination')
  return { data: result.data.map(mapCategory), meta: result.pagination }
}

export async function fetchCategory(id: string): Promise<Category> {
  const result = await api.get<{ category: BackendCategory }>(`/menu/categories/${id}`)
  if (result.error) throw new Error(result.error.message)
  return mapCategory(result.data!.category)
}

export async function createCategory(data: CreateCategoryInput): Promise<Category> {
  const result = await api.post<{ category: BackendCategory }>('/menu/categories', {
    name: data.name,
    sort_order: data.displayOrder,
  })
  if (result.error) throw new Error(result.error.message)
  return mapCategory(result.data!.category)
}

export async function updateCategory(id: string, data: UpdateCategoryInput): Promise<Category> {
  const result = await api.patch<{ category: BackendCategory }>(`/menu/categories/${id}`, {
    name: data.name,
    sort_order: data.displayOrder,
    is_active: data.isActive,
  })
  if (result.error) throw new Error(result.error.message)
  return mapCategory(result.data!.category)
}

export async function deleteCategory(id: string): Promise<void> {
  const result = await api.delete(`/menu/categories/${id}`)
  if (result.error) throw new Error(result.error.message)
}

export async function fetchMenuItems(params?: {
  page?: number
  limit?: number
  categoryId?: string
  isActive?: boolean
  isVegetarian?: boolean
  search?: string
}): Promise<MenuItemListResponse> {
  const result = await api.get<BackendMenuItem[]>('/menu/items', {
    params: {
      page: params?.page,
      limit: params?.limit,
      category_id: params?.categoryId,
      is_active: params?.isActive,
      is_veg: params?.isVegetarian,
      search: params?.search,
    },
  })
  if (result.error) throw new Error(result.error.message)
  if (!result.pagination) throw new Error('Menu item response did not include pagination')
  return { data: result.data.map(mapMenuItem), meta: result.pagination }
}

export async function fetchMenuItem(id: string): Promise<MenuItem> {
  const result = await api.get<{ item: BackendMenuItem }>(`/menu/items/${id}`)
  if (result.error) throw new Error(result.error.message)
  return mapMenuItem(result.data!.item)
}

export async function createMenuItem(data: CreateMenuItemInput): Promise<MenuItem> {
  const formData = new FormData()
  formData.append('category_id', data.categoryId)
  formData.append('name', data.name)
  if (data.description) formData.append('description', data.description)
  if (data.imageUrl) formData.append('image_url', data.imageUrl)
  formData.append('base_price', String(data.price))
  if (data.isVegetarian !== undefined) formData.append('is_veg', String(data.isVegetarian))
  if (data.displayOrder !== undefined) formData.append('sort_order', String(data.displayOrder))
  // Note: image file is appended separately by the caller if provided

  const result = await api.post<{ item: BackendMenuItem }>('/menu/items', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  if (result.error) throw new Error(result.error.message)
  return mapMenuItem(result.data!.item)
}

export async function updateMenuItem(id: string, data: UpdateMenuItemInput): Promise<MenuItem> {
  const formData = new FormData()
  if (data.categoryId) formData.append('category_id', data.categoryId)
  if (data.name) formData.append('name', data.name)
  if (data.description !== undefined) formData.append('description', data.description ?? '')
  if (data.imageUrl !== undefined) formData.append('image_url', data.imageUrl ?? '')
  if (data.price !== undefined) formData.append('base_price', String(data.price))
  if (data.isVegetarian !== undefined) formData.append('is_veg', String(data.isVegetarian))
  if (data.isActive !== undefined) formData.append('is_active', String(data.isActive))
  if (data.displayOrder !== undefined) formData.append('sort_order', String(data.displayOrder))
  // Note: image file is appended separately by the caller if provided

  const result = await api.patch<{ item: BackendMenuItem }>(`/menu/items/${id}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  if (result.error) throw new Error(result.error.message)
  return mapMenuItem(result.data!.item)
}

export async function deleteMenuItem(id: string): Promise<void> {
  const result = await api.delete(`/menu/items/${id}`)
  if (result.error) throw new Error(result.error.message)
}

export async function uploadMenuImage(file: File): Promise<{ url: string; publicId: string }> {
  const formData = new FormData()
  formData.append('file', file)

  const { tokenStore } = await import('@/lib/tokenStore')
  const { useAuthStore } = await import('@/store/authStore')

  const accessToken = tokenStore.accessToken
  const outletId = useAuthStore.getState().getCurrentOutletId()

  const headers: HeadersInit = {}
  if (accessToken) {
    headers['Authorization'] = `Bearer ${accessToken}`
  }
  if (outletId) {
    headers['X-Outlet-Id'] = outletId
  }

  const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/menu/items/upload/image`, {
    method: 'POST',
    credentials: 'include',
    headers,
    body: formData,
  })

  if (!response.ok) {
    const error = await response.json()
    throw new Error(error.error?.message ?? 'Failed to upload image')
  }

  return response.json()
}

export async function fetchMenuItemOptions(menuItemId: string, params?: {
  page?: number
  limit?: number
  kind?: 'variant' | 'addon'
  isActive?: boolean
}): Promise<{ data: MenuItemOption[]; meta: PaginationMeta }> {
  const result = await api.get<Array<Record<string, unknown>>>(`/menu/items/${menuItemId}/options`, {
    params: { page: params?.page, limit: params?.limit, kind: params?.kind, is_active: params?.isActive },
  })
  if (result.error) throw new Error(result.error.message)
  if (!result.pagination) throw new Error('Menu option response did not include pagination')
  return { data: result.data.map(mapOption), meta: result.pagination }
}

export async function createMenuItemOption(menuItemId: string, data: CreateOptionInput): Promise<MenuItemOption> {
  const result = await api.post<{ option: Record<string, unknown> }>(`/menu/items/${menuItemId}/options`, {
    kind: data.kind,
    name: data.name,
    price_delta: data.priceDelta,
  })
  if (result.error) throw new Error(result.error.message)
  return mapOption(result.data!.option)
}

export async function updateMenuItemOption(menuItemId: string, optionId: string, data: UpdateOptionInput): Promise<MenuItemOption> {
  const result = await api.patch<{ option: Record<string, unknown> }>(`/menu/items/${menuItemId}/options/${optionId}`, {
    kind: data.kind,
    name: data.name,
    price_delta: data.priceDelta,
    is_active: data.isActive,
  })
  if (result.error) throw new Error(result.error.message)
  return mapOption(result.data!.option)
}

export async function deleteMenuItemOption(menuItemId: string, optionId: string): Promise<void> {
  const result = await api.delete(`/menu/items/${menuItemId}/options/${optionId}`)
  if (result.error) throw new Error(result.error.message)
}

export async function fetchOutletOverrides(menuItemId: string): Promise<MenuItemOutletOverride[]> {
  const result = await api.get<Array<Record<string, unknown>>>(`/menu/items/${menuItemId}/outlet-overrides`)
  if (result.error) throw new Error(result.error.message)
  return result.data.map((override) => ({
    id: `${String(override.menu_item_id)}:${String(override.outlet_id)}`,
    menuItemId: String(override.menu_item_id),
    outletId: String(override.outlet_id),
    outletName: String((override.outlet as { name?: string } | undefined)?.name ?? ''),
    priceOverride: override.price_override == null ? null : Number(override.price_override),
    isAvailable: Boolean(override.is_available),
    autoUnavailable: Boolean(override.auto_unavailable),
    displayOrder: 0,
  }))
}

function toSnakeCase(obj: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(obj)) {
    const snakeKey = key.replace(/[A-Z]/g, letter => `_${letter.toLowerCase()}`)
    result[snakeKey] = value
  }
  return result
}

export async function updateOutletOverrides(menuItemId: string, data: BulkOutletOverridesInput): Promise<MenuItemOutletOverride[]> {
  const snakeData = {
    overrides: data.overrides.map(o => toSnakeCase(o as unknown as Record<string, unknown>))
  }
  const result = await api.put<Array<Record<string, unknown>>>(`/menu/items/${menuItemId}/outlet-overrides`, snakeData)
  if (result.error) throw new Error(result.error.message)
  return result.data.map((override) => ({
    id: `${String(override.menu_item_id)}:${String(override.outlet_id)}`,
    menuItemId: String(override.menu_item_id),
    outletId: String(override.outlet_id),
    outletName: String((override.outlet as { name?: string } | undefined)?.name ?? ''),
    priceOverride: override.price_override == null ? null : Number(override.price_override),
    isAvailable: Boolean(override.is_available),
    autoUnavailable: Boolean(override.auto_unavailable),
    displayOrder: 0,
  }))
}

export async function toggleAvailability(menuItemId: string, outletId: string, isAvailable: boolean): Promise<MenuItemOutletOverride> {
  const result = await api.patch<Record<string, unknown>>(`/menu/items/${menuItemId}/availability`, {
    outlet_id: outletId,
    is_available: isAvailable,
  })
  if (result.error) throw new Error(result.error.message)
  const override = result.data!
  return {
    id: `${String(override.menu_item_id)}:${String(override.outlet_id)}`,
    menuItemId: String(override.menu_item_id),
    outletId: String(override.outlet_id),
    outletName: String((override.outlet as { name?: string } | undefined)?.name ?? ''),
    priceOverride: override.price_override == null ? null : Number(override.price_override),
    isAvailable: Boolean(override.is_available),
    autoUnavailable: Boolean(override.auto_unavailable),
    displayOrder: 0,
  }
}
