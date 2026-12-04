import { beforeEach, describe, expect, it, vi } from 'vitest'
import { api } from '@/lib/apiClient'
import { fetchIngredients } from './inventory.api'

vi.mock('@/lib/apiClient', () => ({ api: { get: vi.fn() } }))

const getMock = vi.mocked(api.get)

describe('fetchIngredients', () => {
  beforeEach(() => {
    vi.resetAllMocks()
  })

  it('maps the paginated ingredient response returned by the backend', async () => {
    getMock.mockResolvedValue({
      data: {
        ingredients: [
          {
            id: '00000000-0000-4000-8000-000000000001',
            organization_id: '00000000-0000-4000-8000-000000000002',
            name: 'Tomato',
            unit: 'kg',
            default_cost: '50',
            is_active: true,
            _count: { outletStock: 0, recipeItems: 0 },
          },
        ],
        total: 1,
        page: 1,
        limit: 20,
        totalPages: 1,
      },
    } as never)

    const result = await fetchIngredients({ page: 1, limit: 20 }, 'outlet-1')

    expect(getMock).toHaveBeenCalledWith('/inventory/ingredients?page=1&limit=20', {
      outletId: 'outlet-1',
    })
    expect(result).toEqual({
      data: [
        {
          id: '00000000-0000-4000-8000-000000000001',
          organizationId: '00000000-0000-4000-8000-000000000002',
          name: 'Tomato',
          unit: 'kg',
          defaultCost: '50',
          isActive: true,
          _count: { outletStock: 0, recipeItems: 0 },
        },
      ],
      meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
    })
  })

  it('throws the backend error message', async () => {
    getMock.mockResolvedValue({
      error: { code: 'FORBIDDEN', message: 'Forbidden', status: 403 },
    } as never)

    await expect(fetchIngredients()).rejects.toThrow('Forbidden')
  })
})
