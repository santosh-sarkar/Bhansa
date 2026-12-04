import { Router } from 'express';
import { z } from 'zod';

import {
  submitSubscriptionPaymentController,
  reviewSubscriptionPaymentController,
  getSubscriptionPaymentController,
  listSubscriptionPaymentsController,
  initiateSubscriptionEsewaController,
  verifySubscriptionEsewaController,
  esewaWebhookController,
} from '@/controllers/plans/subscription-payment.controller';
import { authMiddleware } from '@/middlewares/auth';
import { requireOrgPermission, requireSuperAdmin } from '@/middlewares/orgPermission';
import { validate } from '@/middlewares/validate';

const subscriptionPaymentRouter = Router();

// Public webhook route (no auth required - secured by eSewa signature)
const esewaWebhookSchema = z.object({
  body: z.object({ data: z.string().min(1).max(4096) }),
});

subscriptionPaymentRouter.post(
  '/subscription/payments/esewa/webhook',
  validate({ body: esewaWebhookSchema.shape.body }),
  esewaWebhookController,
);

// Validation schemas (inline)
const submitSubscriptionPaymentSchema = z.object({
  body: z.object({
    subscription_id: z.string().uuid(),
    amount: z.string().regex(/^\d+(\.\d{1,2})?$/),
    reference: z.string().min(1).max(128),
    period_months: z.coerce.number().int().positive().default(1),
  }),
});

const initiateSubscriptionEsewaSchema = z.object({
  body: z.object({
    plan_id: z.string().uuid().optional(),
    period_months: z.coerce.number().int().positive().max(12),
  }),
});

const verifySubscriptionEsewaSchema = z.object({
  body: z.object({ data: z.string().min(1).max(4096) }),
});

const reviewSubscriptionPaymentSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
  body: z.object({
    action: z.enum(['approve', 'reject']),
  }),
});

const subscriptionPaymentIdSchema = z.object({
  params: z.object({ id: z.string().uuid() }),
});

const listSubscriptionPaymentsSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
    status: z.enum(['pending', 'paid', 'failed', 'cancelled', 'submitted', 'approved', 'rejected']).optional(),
    organization_id: z.string().uuid().optional(),
  }),
});

// All routes require authentication
subscriptionPaymentRouter.use(authMiddleware);

// Owner submits payment reference - requires billing.manage permission
subscriptionPaymentRouter.post(
  '/subscription/payments',
  requireOrgPermission('billing.manage'),
  validate({ body: submitSubscriptionPaymentSchema.shape.body }),
  submitSubscriptionPaymentController,
);

// Owner initiates eSewa payment for subscription - requires billing.manage permission
subscriptionPaymentRouter.post(
  '/subscription/payments/esewa/initiate',
  requireOrgPermission('billing.manage'),
  validate({ body: initiateSubscriptionEsewaSchema.shape.body }),
  initiateSubscriptionEsewaController,
);

subscriptionPaymentRouter.post(
  '/subscription/payments/esewa/verify',
  requireOrgPermission('billing.manage'),
  validate({ body: verifySubscriptionEsewaSchema.shape.body }),
  verifySubscriptionEsewaController,
);

// Super Admin reviews payment - requires Super Admin role
subscriptionPaymentRouter.post(
  '/subscription/payments/:id/review',
  requireSuperAdmin(),
  validate({ params: reviewSubscriptionPaymentSchema.shape.params, body: reviewSubscriptionPaymentSchema.shape.body }),
  reviewSubscriptionPaymentController,
);

// Get payment by ID - requires billing.manage permission
subscriptionPaymentRouter.get(
  '/subscription/payments/:id',
  requireOrgPermission('billing.manage'),
  validate({ params: subscriptionPaymentIdSchema.shape.params }),
  getSubscriptionPaymentController,
);

// List payments - requires billing.manage permission
subscriptionPaymentRouter.get(
  '/subscription/payments',
  requireOrgPermission('billing.manage'),
  validate({ query: listSubscriptionPaymentsSchema.shape.query }),
  listSubscriptionPaymentsController,
);

export { subscriptionPaymentRouter };
