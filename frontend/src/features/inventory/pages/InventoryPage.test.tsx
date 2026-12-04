import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import InventoryPage from './InventoryPage'
import { useAuthStore } from '@/store/authStore'
import * as inventoryApi from '@/features/inventory/services/inventory.api'
import type { User } from '@/store/authStore'

const menuApiMocks = vi.hoisted(() => ({ fetchMenuItems: vi.fn() }))

vi.mock('@/lib/apiClient', () => ({ api: { get: vi.fn() } }))

vi.mock('@/features/menu/services/menu.api', () => ({
  fetchMenuItems: menuApiMocks.fetchMenuItems,
}))

vi.mock('@/features/inventory/services/inventory.api', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/features/inventory/services/inventory.api')>()
  return {
    ...actual,
    fetchIngredients: vi.fn(async () => ({
      data: [{
        id: '00000000-0000-4000-8000-000000000001',
        organizationId: '00000000-0000-4000-8000-000000000002',
        name: 'Tomato',
        unit: 'kg',
        defaultCost: null,
        isActive: true,
      }],
      meta: { page: 1, limit: 100, total: 1, totalPages: 1 },
    })),
  }
})

const testUser: User = {
  id: '00000000-0000-4000-8000-000000000003',
  email: 'manager@example.test',
  fullName: 'Test Manager',
  isActive: true,
  emailVerifiedAt: null,
  organizationId: '00000000-0000-4000-8000-000000000002',
  organizationName: 'Test Restaurant',
  organizationSlug: 'test-restaurant',
  lastOutletId: '00000000-0000-4000-8000-000000000004',
  assignments: [],
  permissions: ['inventory.manage', 'inventory.restock', 'inventory.adjust', 'inventory.wastage', 'menu.edit'],
}

function renderInventoryPage() {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <InventoryPage />
    </QueryClientProvider>,
  )
}

describe('InventoryPage actions', () => {
  beforeEach(() => {
    useAuthStore.setState({ user: testUser })
    menuApiMocks.fetchMenuItems.mockResolvedValue({
      data: [],
      meta: { page: 1, limit: 100, total: 0, totalPages: 0 },
    })
    globalThis.ResizeObserver = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    }
  })

  afterEach(() => {
    vi.restoreAllMocks()
    vi.clearAllMocks()
  })

  it('opens and submits the Add Ingredient dialog', async () => {
    const createIngredient = vi.spyOn(inventoryApi, 'createIngredient').mockResolvedValue({
      id: '00000000-0000-4000-8000-000000000005',
      organizationId: testUser.organizationId,
      name: 'Tomato',
      unit: 'kg',
      defaultCost: null,
      isActive: true,
    })

    renderInventoryPage()
    fireEvent.click(await screen.findByRole('button', { name: /add ingredient/i }))

    await screen.findByRole('dialog')
    fireEvent.change(screen.getByLabelText('Name *'), { target: { value: 'Tomato' } })
    fireEvent.change(screen.getByLabelText('Unit *'), { target: { value: 'kg' } })
    fireEvent.click(screen.getByRole('button', { name: 'Create' }))

    await waitFor(() => expect(createIngredient).toHaveBeenCalledWith({
      name: 'Tomato',
      unit: 'kg',
      defaultCost: undefined,
      isActive: true,
    }))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('loads ingredients and submits the Add Recipe Ingredient dialog', async () => {
    menuApiMocks.fetchMenuItems.mockResolvedValue({
      data: [{
        id: '00000000-0000-4000-8000-000000000006',
        name: 'Tomato Soup',
      }],
      meta: { page: 1, limit: 100, total: 1, totalPages: 1 },
    })
    vi.spyOn(inventoryApi, 'fetchRecipeItems').mockResolvedValue([])
    const createRecipeItem = vi.spyOn(inventoryApi, 'createRecipeItem').mockResolvedValue({
      ingredientId: '00000000-0000-4000-8000-000000000001',
      ingredientName: 'Tomato',
      ingredientUnit: 'kg',
      menuItemId: '00000000-0000-4000-8000-000000000006',
      menuItemName: 'Tomato Soup',
      quantity: '0.5',
    })

    renderInventoryPage()
    fireEvent.click(await screen.findByRole('tab', { name: /recipes/i }))
    fireEvent.click(await screen.findByRole('combobox'))
    fireEvent.click(await screen.findByRole('option', { name: 'Tomato Soup' }))
    fireEvent.click(await screen.findByRole('button', { name: /add ingredient/i }))

    await screen.findByRole('dialog')
    fireEvent.click(screen.getByText('Select ingredient...'))
    fireEvent.click(await screen.findByRole('option', { name: 'Tomato (kg)' }))
    fireEvent.change(screen.getByLabelText('Quantity *'), { target: { value: '0.5' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))

    await waitFor(() => expect(createRecipeItem).toHaveBeenCalledWith(
      '00000000-0000-4000-8000-000000000006',
      { ingredientId: '00000000-0000-4000-8000-000000000001', quantity: '0.5' },
    ))
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  it('shows out of stock when quantity is zero', async () => {
    vi.spyOn(inventoryApi, 'fetchOutletStock').mockResolvedValue({
      data: [{
        outletId: '00000000-0000-4000-8000-000000000004',
        ingredientId: '00000000-0000-4000-8000-000000000001',
        ingredientName: 'Tomato',
        ingredientUnit: 'kg',
        quantity: '0',
        lowThreshold: '0',
        isLow: false,
      }],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
    })

    renderInventoryPage()
    fireEvent.click(await screen.findByRole('tab', { name: /^Stock$/i }))

    expect(await screen.findByText('Out of Stock')).not.toBeNull()
  })

  it.each([
    ['Restock', 'New Restock'],
    ['Adjust', 'New Adjustment'],
    ['Wastage', 'New Wastage'],
  ])('opens and validates the %s dialog', async (tabName, actionName) => {
    renderInventoryPage()
    fireEvent.click(await screen.findByRole('tab', { name: new RegExp(tabName, 'i') }))
    fireEvent.click(await screen.findByRole('button', { name: new RegExp(actionName, 'i') }))

    expect(await screen.findByRole('dialog')).not.toBeNull()
    fireEvent.click(screen.getByRole('button', { name: 'Record' }))
    expect(await screen.findByText('Invalid ingredient ID')).not.toBeNull()
  })
})
