import type { RequestHandler } from 'express';
import { Prisma } from '@prisma/client';

import {
  submitSubscriptionPayment,
  reviewSubscriptionPayment,
  getSubscriptionPaymentById,
  listSubscriptionPayments,
  initiateSubscriptionEsewa,
  verifySubscriptionEsewa,
  verifyEsewaPayment,
} from '@/services/plans/subscription-payment.service';
import { sendSuccess, sendPaginated } from '@/utils/response';

export const submitSubscriptionPaymentController: RequestHandler = async (req, res, next) => {
  try {
    const { subscription_id, amount, reference, period_months } = req.body as {
      subscription_id: string;
      amount: string;
      reference: string;
      period_months?: number;
    };

    const payment = await submitSubscriptionPayment(req.user!, {
      subscription_id,
      amount: new Prisma.Decimal(amount),
      reference,
      period_months,
    });

    sendSuccess(res, payment, { status: 201 });
  } catch (error) {
    next(error);
  }
};

export const reviewSubscriptionPaymentController: RequestHandler = async (req, res, next) => {
  try {
    const { id } = req.params as { id: string };
    const { action } = req.body as { action: 'approve' | 'reject' };

    if (!['approve', 'reject'].includes(action)) {
      return next(new AppError('VALIDATION_ERROR', 'Action must be approve or reject', 400));
    }

    const payment = await reviewSubscriptionPayment(req.user!, id, action);

    sendSuccess(res, payment);
  } catch (error) {
    next(error);
  }
};

export const getSubscriptionPaymentController: RequestHandler = async (req, res, next) => {
  try {
    const { id } = req.params as { id: string };

    const payment = await getSubscriptionPaymentById(req.user!, id);

    sendSuccess(res, payment);
  } catch (error) {
    next(error);
  }
};

export const listSubscriptionPaymentsController: RequestHandler = async (req, res, next) => {
  try {
    const { page = 1, limit = 20, status, organization_id } = req.query as {
      page?: string;
      limit?: string;
      status?: string;
      organization_id?: string;
    };

    const result = await listSubscriptionPayments(req.user!, {
      page: Number(page),
      limit: Number(limit),
      status,
      organization_id,
    });

    sendPaginated(res, result.payments, {
      page: result.page,
      limit: result.limit,
      total: result.total,
    });
  } catch (error) {
    next(error);
  }
};

export const initiateSubscriptionEsewaController: RequestHandler = async (req, res, next) => {
  try {
    const { period_months, plan_id } = req.body as { period_months: number; plan_id?: string };

    if (!period_months || period_months < 1 || period_months > 12) {
      return next(new AppError('VALIDATION_ERROR', 'period_months must be between 1 and 12', 400));
    }

    const result = await initiateSubscriptionEsewa(req.user!, period_months, plan_id);

    sendSuccess(res, result);
  } catch (error) {
    next(error);
  }
};

export const verifySubscriptionEsewaController: RequestHandler = async (req, res, next) => {
  try {
    const { data } = req.body as { data: string };
    const result = await verifySubscriptionEsewa(req.user!, data);
    sendSuccess(res, result);
  } catch (error) {
    next(error);
  }
};

/**
 * eSewa webhook (IPN) endpoint - receives payment callbacks directly from eSewa.
 * No authentication required - secured by eSewa signature verification.
 */
export const esewaWebhookController: RequestHandler = async (req, res, next) => {
  try {
    const { data } = req.body as { data: string };

    if (!data || typeof data !== 'string') {
      // Return 200 to prevent eSewa retries for malformed requests
      res.status(200).json({ received: true, error: 'Missing data field' });
      return;
    }

    let callback: Record<string, unknown>;
    try {
      const parsed: unknown = JSON.parse(Buffer.from(data, 'base64').toString('utf8'));
      if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) throw new Error('Invalid callback');
      callback = parsed as Record<string, unknown>;
    } catch {
      // Return 200 to prevent eSewa retries for invalid data
      res.status(200).json({ received: true, error: 'Invalid callback data' });
      return;
    }

    // Use shared verification logic (will throw on signature mismatch, but we catch and return 200)
    try {
      const result = await verifyEsewaPayment(callback);
      res.status(200).json({ received: true, verified: result.verified, payment_id: result.payment_id });
    } catch (error) {
      // Log error but return 200 to prevent eSewa retries
      // eSewa will retry on non-2xx responses
      console.error('[eSewa Webhook] Verification failed:', error instanceof Error ? error.message : error);
      res.status(200).json({ received: true, verified: false, error: 'Verification failed' });
    }
  } catch (error) {
    // Return 200 even on unexpected errors to prevent eSewa retries
    console.error('[eSewa Webhook] Unexpected error:', error instanceof Error ? error.message : error);
    res.status(200).json({ received: true, verified: false, error: 'Internal error' });
  }
};

// Import AppError
import { AppError } from '@/errors/AppError';
