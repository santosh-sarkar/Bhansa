import { z } from 'zod';

import { registry } from '@/swagger';

import { errorResponse, successResponse, paginatedResponseSchema } from '@/swagger/schemas/common';

const listSubscriptionPaymentsSchema = z.object({
  query: z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
    status: z.enum(['pending', 'paid', 'failed', 'cancelled', 'submitted', 'approved', 'rejected']).optional(),
    organization_id: z.string().uuid().optional(),
  }),
});

const subscriptionPaymentDetailSchema = z.object({
  id: z.string().uuid(),
  organization_id: z.string().uuid(),
  subscription_id: z.string().uuid(),
  amount: z.string(),
  reference: z.string(),
  status: z.enum(['pending', 'paid', 'failed', 'cancelled']),
  period_months: z.number().int().positive(),
  provider: z.string(),
  transaction_uuid: z.string().nullable(),
  provider_ref: z.string().nullable(),
  raw_callback: z.unknown().nullable(),
  paid_at: z.string().datetime().nullable(),
  created_at: z.string().datetime(),
  subscription: z.object({
    id: z.string().uuid(),
    status: z.string(),
    plan: z.object({
      name: z.string(),
      price_monthly: z.string(),
    }),
  }),
});

const subscriptionPaymentListItemSchema = z.object({
  id: z.string().uuid(),
  subscription_id: z.string().uuid(),
  plan_name: z.string().nullable(),
  amount: z.string(),
  reference: z.string(),
  status: z.enum(['pending', 'paid', 'failed', 'cancelled']),
  period_months: z.number().int().positive(),
  provider: z.string(),
  provider_ref: z.string().nullable(),
  raw_callback: z.unknown().nullable(),
  paid_at: z.string().datetime().nullable(),
  created_at: z.string().datetime(),
});

const initiateSubscriptionEsewaSchema = z.object({
  body: z.object({
    plan_id: z.string().uuid().optional(),
    period_months: z.number().int().positive().max(12),
  }),
});

const verifySubscriptionEsewaSchema = z.object({
  body: z.object({ data: z.string().min(1).max(4096) }),
});

const verifySubscriptionEsewaResultSchema = z.object({
  payment_id: z.string().uuid(),
  subscription_id: z.string().uuid(),
  payment_status: z.string(),
  subscription_status: z.string(),
  verified: z.boolean(),
});

const subscriptionEsewaInitiateResultSchema = z.object({
  form_url: z.string().url(),
  form_fields: z.record(z.string(), z.string()),
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/subscription/payments',
  tags: ['Subscription', 'Payments'],
  summary: 'Submit subscription payment reference (legacy manual fallback)',
  description:
    'Owner submits a payment reference (e.g., bank transfer reference) for subscription renewal. ' +
    'Creates a pending payment that requires Super Admin approval. Requires billing.manage permission.',
  security: [{ bearerAuth: [] }],
  request: {
    body: {
      content: {
        'application/json': {
          schema: z.object({
            subscription_id: z.string().uuid(),
            amount: z.string().regex(/^\d+(\.\d{1,2})?$/),
            reference: z.string().min(1).max(128),
            period_months: z.number().int().positive().default(1),
          }),
        },
      },
    },
  },
  responses: {
    201: successResponse('Subscription payment submitted', subscriptionPaymentDetailSchema),
    400: errorResponse('Validation error or subscription not renewable'),
    401: errorResponse('Unauthenticated'),
    403: errorResponse('Forbidden or requires billing.manage permission'),
    404: errorResponse('Subscription not found'),
    409: errorResponse('Pending payment already exists'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/subscription/payments/esewa/initiate',
  tags: ['Subscription', 'Payments'],
  summary: 'Initiate eSewa payment for subscription renewal or plan change',
  description:
    'Owner initiates an eSewa payment for subscription renewal. Amount is computed from plan price × months. ' +
    'Returns signed form fields for eSewa redirect. The signed fields are total_amount, transaction_uuid, product_code. Requires billing.manage permission.',
  security: [{ bearerAuth: [] }],
  request: {
    body: {
      content: {
        'application/json': { schema: initiateSubscriptionEsewaSchema.shape.body },
      },
    },
  },
  responses: {
    200: successResponse('eSewa payment initiated', subscriptionEsewaInitiateResultSchema),
    400: errorResponse('Validation error or subscription not renewable'),
    401: errorResponse('Unauthenticated'),
    403: errorResponse('Forbidden or requires billing.manage permission'),
    404: errorResponse('Subscription not found'),
    500: errorResponse('Platform eSewa not configured'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/subscription/payments/esewa/verify',
  tags: ['Subscription', 'Payments'],
  summary: 'Verify eSewa subscription payment',
  description:
    'Verifies the signed eSewa callback, checks transaction identity and amount, then confirms status with eSewa. ' +
    'A confirmed payment is applied once and extends the subscription. Requires billing.manage permission.',
  security: [{ bearerAuth: [] }],
  request: {
    body: {
      content: {
        'application/json': { schema: verifySubscriptionEsewaSchema.shape.body },
      },
    },
  },
  responses: {
    200: successResponse('eSewa payment verification result', verifySubscriptionEsewaResultSchema),
    400: errorResponse('Invalid callback or transaction mismatch'),
    401: errorResponse('Unauthenticated'),
    403: errorResponse('Forbidden or invalid callback signature'),
    404: errorResponse('Subscription payment not found'),
    502: errorResponse('Could not verify payment status with eSewa'),
  },
});

registry.registerPath({
  method: 'post',
  path: '/api/v1/subscription/payments/{id}/review',
  tags: ['Subscription', 'Payments'],
  summary: 'Review subscription payment (Super Admin)',
  description:
    'Super Admin approves or rejects a submitted subscription payment. ' +
    'On approval, extends the subscription period. Requires Super Admin role.',
  security: [{ bearerAuth: [] }],
  request: {
    params: z.object({ id: z.string().uuid() }),
    body: {
      content: {
        'application/json': { schema: z.object({ action: z.enum(['approve', 'reject']) }) },
      },
    },
  },
  responses: {
    200: successResponse('Subscription payment reviewed', subscriptionPaymentDetailSchema),
    400: errorResponse('Validation error or already reviewed'),
    401: errorResponse('Unauthenticated'),
    403: errorResponse('Forbidden - Super Admin required'),
    404: errorResponse('Payment not found'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/subscription/payments/{id}',
  tags: ['Subscription', 'Payments'],
  summary: 'Get subscription payment by ID',
  description: 'Returns subscription payment details. Owner sees their own; Super Admin sees all. Requires billing.manage permission.',
  security: [{ bearerAuth: [] }],
  request: { params: z.object({ id: z.string().uuid() }) },
  responses: {
    200: successResponse('Subscription payment details', subscriptionPaymentDetailSchema),
    401: errorResponse('Unauthenticated'),
    403: errorResponse('Forbidden'),
    404: errorResponse('Payment not found'),
  },
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/subscription/payments',
  tags: ['Subscription', 'Payments'],
  summary: 'List subscription payments',
  description: 'Returns paginated list of subscription payments. Owner sees their organization; Super Admin sees all. Requires billing.manage permission.',
  security: [{ bearerAuth: [] }],
  request: { query: listSubscriptionPaymentsSchema.shape.query },
  responses: {
    200: {
      description: 'Subscription payments list',
      content: {
        'application/json': {
          schema: paginatedResponseSchema(subscriptionPaymentListItemSchema),
        },
      },
    },
    401: errorResponse('Unauthenticated'),
    403: errorResponse('Forbidden or requires billing.manage permission'),
  },
});
