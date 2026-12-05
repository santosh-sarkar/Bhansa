import type { Request, Response } from 'express';
import type { Prisma } from '@prisma/client';

import { AppError } from '@/errors/AppError';
import { prisma } from '@/lib/prisma';
import { generateSecureToken, hashToken } from '@/utils/token';
import { GUEST_COOKIE_NAME, setGuestCookie, clearGuestCookie } from '@/utils/cookies';
import { getIO } from '@/lib/socket';
import { emitToOutletManagers } from '@/lib/socket';
import { createOutletNotification } from '@/services/notification/notification.service';

export interface PublicSessionStartInput {
  qrToken: string;
}

export interface PublicSessionResult {
  session: {
    id: string;
    outlet_id: string;
    table_id: string;
    status: string;
    opened_at: Date;
  };
  table: {
    id: string;
    label: string;
    seats: number | null;
  };
  outlet: {
    id: string;
    name: string;
  };
}

export interface CurrentSessionResult {
  session: {
    id: string;
    outlet_id: string;
    table_id: string;
    status: string;
    opened_at: Date;
  };
  table: {
    id: string;
    label: string;
    seats: number | null;
  };
  outlet: {
    id: string;
    name: string;
    tax_percent: string;
    service_charge_percent: string;
  };
  orders: Array<{
    id: string;
    order_number: number;
    status: string;
    subtotal: string;
    tax_amount: string;
    discount_amount: string;
    total: string;
    created_at: Date;
    items: Array<{
      id: string;
      menu_item_id: string;
      name: string;
      quantity: number;
      unit_price: string;
      total_price: string;
      status: string;
      options: Prisma.JsonValue;
    }>;
  }>;
}

/**
 * Starts a new table session or joins an existing open session for the given QR token.
 * Sets a guest token cookie for session identification.
 */
export async function startOrJoinTableSession(
  input: PublicSessionStartInput,
  res: Response,
): Promise<PublicSessionResult> {
  // Resolve the QR token to get table and outlet
  const table = await prisma.diningTable.findFirst({
    where: {
      qr_token: input.qrToken,
      is_active: true,
      outlet: {
        is_active: true,
        deleted_at: null,
      },
    },
    include: {
      outlet: {
        select: {
          id: true,
          name: true,
          is_active: true,
          deleted_at: true,
        },
      },
    },
  });

  if (!table) {
    throw new AppError('NOT_FOUND', 'Invalid QR token', 404);
  }

  if (!table.outlet.is_active || table.outlet.deleted_at) {
    throw new AppError('NOT_FOUND', 'Outlet not available', 404);
  }

  // Check if there's already an open session for this table
  const existingSession = await prisma.tableSession.findFirst({
    where: {
      table_id: table.id,
      status: 'open',
    },
    select: {
      id: true,
      outlet_id: true,
      table_id: true,
      status: true,
      opened_at: true,
      guest_token: true,
    },
  });

  if (existingSession) {
    // Join existing session. Guest tokens are stored hashed and cannot be
    // recovered, so issue a fresh token for this device and rotate the hash.
    const guestToken = generateSecureToken();
    const guestTokenHash = hashToken(guestToken);

    await prisma.tableSession.update({
      where: { id: existingSession.id },
      data: { guest_token: guestTokenHash },
    });

    setGuestCookie(res, guestToken);

    return {
      session: {
        id: existingSession.id,
        outlet_id: existingSession.outlet_id,
        table_id: existingSession.table_id,
        status: existingSession.status,
        opened_at: existingSession.opened_at,
      },
      table: {
        id: table.id,
        label: table.label,
        seats: table.seats,
      },
      outlet: {
        id: table.outlet.id,
        name: table.outlet.name,
      },
    };
  }

  // Create new session with a guest token
  const guestToken = generateSecureToken();
  const guestTokenHash = hashToken(guestToken);

  const newSession = await prisma.tableSession.create({
    data: {
      outlet_id: table.outlet_id,
      table_id: table.id,
      guest_token: guestTokenHash,
      status: 'open',
    },
    select: {
      id: true,
      outlet_id: true,
      table_id: true,
      status: true,
      opened_at: true,
    },
  });

  // Set guest cookie
  setGuestCookie(res, guestToken);

  return {
    session: {
      id: newSession.id,
      outlet_id: newSession.outlet_id,
      table_id: newSession.table_id,
      status: newSession.status,
      opened_at: newSession.opened_at,
    },
    table: {
      id: table.id,
      label: table.label,
      seats: table.seats,
    },
    outlet: {
      id: table.outlet.id,
      name: table.outlet.name,
    },
  };
}

/**
 * Gets the current session for the guest based on the guest token cookie.
 */
export async function getCurrentSession(req: Request): Promise<CurrentSessionResult> {
  const cookies = req.cookies as Record<string, string | undefined>;
  const guestToken = cookies[GUEST_COOKIE_NAME];

  if (!guestToken) {
    throw new AppError('NOT_FOUND', 'No active session', 404);
  }

  const guestTokenHash = hashToken(guestToken);

  interface SessionWithIncludes {
    id: string;
    outlet_id: string;
    table_id: string;
    status: string;
    opened_at: Date;
    table: { id: string; label: string; seats: number | null };
    outlet: {
      id: string;
      name: string;
      tax_percent: Prisma.Decimal;
      service_charge_percent: Prisma.Decimal;
    };
    orders: Array<{
      id: string;
      order_number: number;
      status: string;
      subtotal: Prisma.Decimal;
      tax_amount: Prisma.Decimal;
      discount_amount: Prisma.Decimal;
      total: Prisma.Decimal;
      created_at: Date;
      items: Array<{
        id: string;
        menu_item_id: string;
        item_name: string;
        quantity: number;
        unit_price: Prisma.Decimal;
        line_total: Prisma.Decimal;
        status: string;
        options: Prisma.JsonValue;
      }>;
    }>;
  }

  const session = (await prisma.tableSession.findFirst({
    where: {
      guest_token: guestTokenHash,
      status: { not: 'closed' },
    },
    include: {
      table: {
        select: {
          id: true,
          label: true,
          seats: true,
        },
      },
      outlet: {
        select: {
          id: true,
          name: true,
          tax_percent: true,
          service_charge_percent: true,
        },
      },
      orders: {
        where: {
          status: { notIn: ['cancelled'] },
        },
        include: {
          items: {
            select: {
              id: true,
              menu_item_id: true,
              item_name: true,
              quantity: true,
              unit_price: true,
              line_total: true,
              status: true,
              options: true,
            },
          },
        },
        orderBy: { created_at: 'asc' },
      },
    },
  })) as SessionWithIncludes | null;

  if (!session) {
    throw new AppError('NOT_FOUND', 'No active session', 404);
  }

  return {
    session: {
      id: session.id,
      outlet_id: session.outlet_id,
      table_id: session.table_id,
      status: session.status,
      opened_at: session.opened_at,
    },
    table: {
      id: session.table.id,
      label: session.table.label,
      seats: session.table.seats,
    },
    outlet: {
      id: session.outlet.id,
      name: session.outlet.name,
      tax_percent: session.outlet.tax_percent.toString(),
      service_charge_percent: session.outlet.service_charge_percent.toString(),
    },
    orders: session.orders.map((order) => ({
      id: order.id,
      order_number: order.order_number,
      status: order.status,
      subtotal: order.subtotal.toString(),
      tax_amount: order.tax_amount.toString(),
      discount_amount: order.discount_amount.toString(),
      total: order.total.toString(),
      created_at: order.created_at,
      items: order.items.map((item) => ({
        id: item.id,
        menu_item_id: item.menu_item_id,
        name: item.item_name,
        quantity: item.quantity,
        unit_price: item.unit_price.toString(),
        total_price: item.line_total.toString(),
        status: item.status,
        options: Array.isArray(item.options) ? item.options : [],
      })),
    })),
  };
}

/**
 * Requests the bill for the current guest session.
 * Changes session status to bill_requested and table status to needs_bill.
 */
export async function requestBillPublic(req: Request): Promise<{ success: boolean }> {
  const cookies = req.cookies as Record<string, string | undefined>;
  const guestToken = cookies[GUEST_COOKIE_NAME];

  if (!guestToken) {
    throw new AppError('UNAUTHENTICATED', 'No active session', 401);
  }

  const { hashToken } = await import('@/utils/token');
  const guestTokenHash = hashToken(guestToken);

  const session = await prisma.tableSession.findFirst({
    where: { guest_token: guestTokenHash },
    include: {
      table: true,
      orders: {
        where: { status: { notIn: ['cancelled'] } },
        select: { id: true, status: true },
      },
    },
  });

  if (!session) {
    throw new AppError('NOT_FOUND', 'No active session', 404);
  }

  if (session.status === 'bill_requested') {
    throw new AppError('VALIDATION_ERROR', 'Bill already requested', 400);
  }

  if (session.status === 'closed') {
    throw new AppError('VALIDATION_ERROR', 'Session already closed', 400);
  }

  if (session.orders.length === 0) {
    throw new AppError('VALIDATION_ERROR', 'Place an order before requesting the bill', 400);
  }

  const hasUnservedOrders = session.orders.some(
    (order) => order.status !== 'served' && order.status !== 'completed',
  );

  if (hasUnservedOrders) {
    throw new AppError(
      'VALIDATION_ERROR',
      'All orders must be served before requesting the bill',
      400,
    );
  }

  await prisma.$transaction(async (tx) => {
    await tx.tableSession.update({
      where: { id: session.id },
      data: { status: 'bill_requested' },
    });

    if (session.table_id) {
      await tx.diningTable.update({
        where: { id: session.table_id },
        data: { status: 'needs_bill' },
      });
    }
  });

  // Emit socket event for bill requested
  const io = getIO();
  if (io && session.table_id) {
    emitToOutletManagers(io, session.table.outlet_id, 'session:bill_requested', {
      sessionId: session.id,
      tableLabel: session.table.label,
    });
  }

  // Notify outlet managers/owners of bill request
  await createOutletNotification(session.outlet_id, 'bill.requested', {
    session_id: session.id,
    table_label: session.table.label,
  });

  return { success: true };
}

export { clearGuestCookie };
