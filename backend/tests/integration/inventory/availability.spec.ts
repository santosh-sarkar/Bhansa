import { beforeAll, describe, expect, it } from '@jest/globals';
import request from 'supertest';

import { createApp } from '@/app';
import { prisma } from '@/lib/prisma';
import { resetDatabase } from '../../helpers/database';
import {
  createIsolatedTenants,
  createSession,
  createTrialSubscription,
  tenantApi,
  type TestTenant,
  type TenantSession,
  type TenantApi,
} from '../../helpers/tenant';

const app = createApp();

describe('Menu availability follows order stock changes', () => {
  let tenant: TestTenant;
  let waiterSession: TenantSession;
  let waiterApi: TenantApi;
  let menuItemId: string;
  let ingredientId: string;
  let tableId: string;
  let tableQrToken: string;

  const getAutoUnavailable = async (): Promise<boolean | undefined> => {
    const override = await prisma.menuItemOutletOverride.findUnique({
      where: {
        menu_item_id_outlet_id: {
          menu_item_id: menuItemId,
          outlet_id: tenant.outlet.id,
        },
      },
      select: { auto_unavailable: true },
    });
    return override?.auto_unavailable;
  };

  const getStockQuantity = async (): Promise<number> => {
    const stock = await prisma.outletStock.findUniqueOrThrow({
      where: {
        outlet_id_ingredient_id: {
          outlet_id: tenant.outlet.id,
          ingredient_id: ingredientId,
        },
      },
    });
    return Number(stock.quantity);
  };

  beforeAll(async () => {
    await resetDatabase();
    const { tenantA } = await createIsolatedTenants();
    tenant = tenantA;

    await createTrialSubscription(tenant.organization.id);

    waiterSession = await createSession(tenant.users.waiter, tenant.outlet.id);
    waiterApi = tenantApi(app, waiterSession);

    const category = await prisma.menuCategory.create({
      data: { organization_id: tenant.organization.id, name: 'Availability', sort_order: 1 },
    });

    const menuItem = await prisma.menuItem.create({
      data: {
        organization_id: tenant.organization.id,
        category_id: category.id,
        name: 'Availability Dish',
        base_price: '100.00',
        is_active: true,
      },
    });
    menuItemId = menuItem.id;

    const ingredient = await prisma.ingredient.create({
      data: {
        organization_id: tenant.organization.id,
        name: 'Availability Ingredient',
        unit: 'kg',
      },
    });
    ingredientId = ingredient.id;

    await prisma.recipeItem.create({
      data: { menu_item_id: menuItemId, ingredient_id: ingredientId, quantity: 1 },
    });

    // Exactly one serving in stock.
    await prisma.outletStock.create({
      data: {
        outlet_id: tenant.outlet.id,
        ingredient_id: ingredientId,
        quantity: 1,
      },
    });

    const table = await prisma.diningTable.create({
      data: {
        outlet_id: tenant.outlet.id,
        label: 'Availability Table',
        seats: 4,
        qr_token: 'qr-availability-table',
        is_active: true,
      },
    });
    tableId = table.id;
    tableQrToken = table.qr_token;
  });

  it('marks the item unavailable when an order uses the last stock and re-enables it on cancel', async () => {
    // Public orders start as pending_confirmation, so stock is deducted when
    // staff confirm the order.
    const sessionRes = await request(app)
      .post('/api/v1/public/sessions')
      .send({ qrToken: tableQrToken });

    const guestCookie = sessionRes.headers['set-cookie']?.[0];
    if (!guestCookie) throw new Error('No guest cookie received');
    const guestToken = guestCookie.split(';')[0]?.split('=')[1];
    if (!guestToken) throw new Error('No guest token in cookie');

    const createRes = await request(app)
      .post('/api/v1/public/orders')
      .set('Cookie', `guest_token=${guestToken}`)
      .send({
        idempotencyKey: `availability-${Date.now()}`,
        items: [{ menuItemId, quantity: 1 }],
      });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.order.status).toBe('pending_confirmation');
    const orderId = createRes.body.data.order.id as string;

    const confirmRes = await waiterApi.patch(`/api/v1/orders/${orderId}/confirm`);
    expect(confirmRes.status).toBe(200);

    expect(await getStockQuantity()).toBe(0);
    expect(await getAutoUnavailable()).toBe(true);

    const cancelRes = await request(app)
      .delete(`/api/v1/orders/${orderId}`)
      .set('Cookie', waiterSession.cookie)
      .set('X-Outlet-Id', tenant.outlet.id)
      .send({ reason: 'Customer changed mind' });

    expect(cancelRes.status).toBe(200);
    expect(cancelRes.body.data.order.status).toBe('cancelled');

    expect(await getStockQuantity()).toBe(1);
    expect(await getAutoUnavailable()).toBe(false);
  });

  it('deducts stock when a staff order is created', async () => {
    const createRes = await waiterApi.post('/api/v1/orders', {
      table_id: tableId,
      items: [{ menuItemId, quantity: 1 }],
    });

    expect(createRes.status).toBe(201);
    expect(createRes.body.data.order.status).toBe('placed');
    const orderId = createRes.body.data.order.id as string;

    expect(await getStockQuantity()).toBe(0);
    expect(await getAutoUnavailable()).toBe(true);

    // Cancelling restores the stock and availability.
    const cancelRes = await request(app)
      .delete(`/api/v1/orders/${orderId}`)
      .set('Cookie', waiterSession.cookie)
      .set('X-Outlet-Id', tenant.outlet.id)
      .send({ reason: 'Staff order cancelled' });

    expect(cancelRes.status).toBe(200);
    expect(await getStockQuantity()).toBe(1);
    expect(await getAutoUnavailable()).toBe(false);
  });
});
