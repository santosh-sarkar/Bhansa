import type { Prisma } from '@prisma/client';
import { createHmac, timingSafeEqual } from 'node:crypto';

import { env } from '@/config/env';
import { AppError } from '@/errors/AppError';
import { prisma } from '@/lib/prisma';
import type { StaffActor } from '@/services/staff/access';

export interface SubscriptionPaymentDetail {
  id: string;
  organization_id: string;
  subscription_id: string;
  amount: string;
  reference: string;
  status: string;
  period_months: number;
  reviewed_by: string | null;
  reviewed_at: Date | null;
  created_at: Date;
  subscription: {
    id: string;
    status: string;
    plan: {
      name: string;
      price_monthly: string;
    };
  };
}

export interface SubscriptionPaymentListItem {
  id: string;
  organization_id: string;
  subscription_id: string;
  plan_name: string | null;
  amount: string;
  reference: string;
  status: string;
  period_months: number;
  reviewed_by: string | null;
  reviewed_at: Date | null;
  provider: string;
  provider_ref: string | null;
  raw_callback: Prisma.JsonValue | null;
  paid_at: Date | null;
  created_at: Date;
}

/**
 * Owner submits a subscription payment reference.
 * Creates a pending subscription payment record.
 */
export async function submitSubscriptionPayment(
  actor: StaffActor,
  input: {
    subscription_id: string;
    amount: Prisma.Decimal;
    reference: string;
    period_months?: number;
  },
): Promise<SubscriptionPaymentDetail> {
  if (!actor.organization_id) {
    throw new AppError('FORBIDDEN', 'User must belong to an organization', 403);
  }

  // Verify subscription belongs to the organization
  const subscription = await prisma.subscription.findUnique({
    where: { id: input.subscription_id },
    select: { id: true, organization_id: true, status: true, plan: { select: { name: true, price_monthly: true } } },
  });

  if (!subscription) {
    throw new AppError('NOT_FOUND', 'Subscription not found', 404);
  }

  if (subscription.organization_id !== actor.organization_id) {
    throw new AppError('NOT_FOUND', 'Subscription not found', 404);
  }

  // Check if subscription is in a state that allows renewal
  if (!['active', 'grace', 'suspended'].includes(subscription.status)) {
    throw new AppError('VALIDATION_ERROR', 'Subscription cannot be renewed in current state', 400);
  }

  // Check for existing pending payment for this subscription
  const existingPending = await prisma.subscriptionPayment.findFirst({
    where: {
      subscription_id: input.subscription_id,
      status: 'submitted',
    },
  });

  if (existingPending) {
    throw new AppError('CONFLICT', 'A pending payment already exists for this subscription', 409);
  }

  // Create subscription payment record
  const payment = await prisma.subscriptionPayment.create({
    data: {
      organization_id: actor.organization_id,
      subscription_id: input.subscription_id,
      amount: input.amount,
      reference: input.reference,
      status: 'submitted',
      period_months: input.period_months ?? 1,
    },
    include: {
      subscription: {
        include: {
          plan: { select: { name: true, price_monthly: true } },
        },
      },
    },
  });

  return {
    id: payment.id,
    organization_id: payment.organization_id,
    subscription_id: payment.subscription_id,
    amount: payment.amount.toString(),
    reference: payment.reference,
    status: payment.status,
    period_months: payment.period_months,
    reviewed_by: payment.reviewed_by,
    reviewed_at: payment.reviewed_at,
    created_at: payment.created_at,
    subscription: {
      id: payment.subscription.id,
      status: payment.subscription.status,
      plan: {
        name: payment.subscription.plan.name,
        price_monthly: payment.subscription.plan.price_monthly.toString(),
      },
    },
  };
}

/**
 * Super Admin reviews a subscription payment (approve or reject).
 */
export async function reviewSubscriptionPayment(
  actor: StaffActor,
  paymentId: string,
  action: 'approve' | 'reject',
): Promise<SubscriptionPaymentDetail> {
  if (!actor.organization_id) {
    throw new AppError('FORBIDDEN', 'User must belong to an organization', 403);
  }

  // Check if user is super admin
  if (!actor.is_super_admin) {
    throw new AppError('FORBIDDEN', 'Super Admin access required', 403);
  }

  const payment = await prisma.subscriptionPayment.findUnique({
    where: { id: paymentId },
    include: {
      subscription: {
        include: {
          plan: { select: { name: true, price_monthly: true } },
        },
      },
    },
  });

  if (!payment) {
    throw new AppError('NOT_FOUND', 'Subscription payment not found', 404);
  }

  if (payment.status !== 'submitted') {
    throw new AppError('VALIDATION_ERROR', 'Payment already reviewed', 400);
  }

  const newStatus = action === 'approve' ? 'approved' : 'rejected';

  const updatedPayment = await prisma.$transaction(async (tx) => {
    // Update payment status
    const updated = await tx.subscriptionPayment.update({
      where: { id: paymentId },
      data: {
        status: newStatus,
        reviewed_by: actor.id,
        reviewed_at: new Date(),
      },
      include: {
        subscription: {
          include: {
            plan: { select: { name: true, price_monthly: true } },
          },
        },
      },
    });

    // If approved, extend the subscription
    if (action === 'approve') {
      const subscription = await tx.subscription.findUnique({
        where: { id: payment.subscription_id },
        select: { current_period_end: true, status: true },
      });

      if (!subscription) {
        throw new AppError('NOT_FOUND', 'Subscription not found', 404);
      }

      // Calculate new period end date
      const baseDate = subscription.current_period_end && subscription.current_period_end > new Date()
        ? new Date(subscription.current_period_end)
        : new Date();

      const periodMonths = payment.period_months || 1;
      const newPeriodEnd = new Date(baseDate);
      newPeriodEnd.setMonth(newPeriodEnd.getMonth() + periodMonths);

      // Update subscription
      await tx.subscription.update({
        where: { id: payment.subscription_id },
        data: {
          status: 'active',
          current_period_end: newPeriodEnd,
          // Clear grace period if any
          grace_ends_at: null,
        },
      });
    }

    return updated;
  });

  return {
    id: updatedPayment.id,
    organization_id: updatedPayment.organization_id,
    subscription_id: updatedPayment.subscription_id,
    amount: updatedPayment.amount.toString(),
    reference: updatedPayment.reference,
    status: updatedPayment.status,
    period_months: updatedPayment.period_months,
    reviewed_by: updatedPayment.reviewed_by,
    reviewed_at: updatedPayment.reviewed_at,
    created_at: updatedPayment.created_at,
    subscription: {
      id: updatedPayment.subscription.id,
      status: updatedPayment.subscription.status,
      plan: {
        name: updatedPayment.subscription.plan.name,
        price_monthly: updatedPayment.subscription.plan.price_monthly.toString(),
      },
    },
  };
}

/**
 * Gets a subscription payment by ID.
 */
export async function getSubscriptionPaymentById(
  actor: StaffActor,
  paymentId: string,
): Promise<SubscriptionPaymentDetail> {
  if (!actor.organization_id) {
    throw new AppError('FORBIDDEN', 'User must belong to an organization', 403);
  }

  const payment = await prisma.subscriptionPayment.findUnique({
    where: { id: paymentId },
    include: {
      subscription: {
        include: {
          plan: { select: { name: true, price_monthly: true } },
        },
      },
    },
  });

  if (!payment) {
    throw new AppError('NOT_FOUND', 'Subscription payment not found', 404);
  }

  // Owner can only see their own organization's payments
  if (!actor.is_super_admin && payment.organization_id !== actor.organization_id) {
    throw new AppError('FORBIDDEN', 'No access to this payment', 403);
  }

  return {
    id: payment.id,
    organization_id: payment.organization_id,
    subscription_id: payment.subscription_id,
    amount: payment.amount.toString(),
    reference: payment.reference,
    status: payment.status,
    period_months: payment.period_months,
    reviewed_by: payment.reviewed_by,
    reviewed_at: payment.reviewed_at,
    created_at: payment.created_at,
    subscription: {
      id: payment.subscription.id,
      status: payment.subscription.status,
      plan: {
        name: payment.subscription.plan.name,
        price_monthly: payment.subscription.plan.price_monthly.toString(),
      },
    },
  };
}

/**
 * Lists subscription payments with filters.
 */
export async function listSubscriptionPayments(
  actor: StaffActor,
  filters: {
    page: number;
    limit: number;
    status?: string;
    organization_id?: string;
  },
) {
  if (!actor.organization_id) {
    throw new AppError('FORBIDDEN', 'User must belong to an organization', 403);
  }

  const isSuperAdmin = actor.is_super_admin;

  const where: Prisma.SubscriptionPaymentWhereInput = isSuperAdmin
    ? {}
    : { organization_id: actor.organization_id };

  if (filters.status) {
    where.status = filters.status;
  }

  if (filters.organization_id) {
    if (!isSuperAdmin && filters.organization_id !== actor.organization_id) {
      throw new AppError('FORBIDDEN', 'No access to this organization', 403);
    }
    where.organization_id = filters.organization_id;
  }

  const [payments, total] = await Promise.all([
    prisma.subscriptionPayment.findMany({
      where,
      include: {
        plan: { select: { name: true } },
        subscription: {
          include: {
            plan: { select: { name: true, price_monthly: true } },
          },
        },
        organization: {
          select: { name: true },
        },
      },
      orderBy: { created_at: 'desc' },
      skip: (filters.page - 1) * filters.limit,
      take: filters.limit,
    }),
    prisma.subscriptionPayment.count({ where }),
  ]);

  return {
    payments: payments.map((payment) => ({
      id: payment.id,
      organization_id: payment.organization_id,
      organization_name: payment.organization?.name ?? null,
      subscription_id: payment.subscription_id,
      plan_name: payment.plan?.name ?? null,
      amount: payment.amount.toString(),
      reference: payment.reference,
      status: payment.status,
      period_months: payment.period_months,
      reviewed_by: payment.reviewed_by,
      reviewed_at: payment.reviewed_at,
      provider: payment.provider,
      provider_ref: payment.provider_ref,
      raw_callback: payment.raw_callback,
      paid_at: payment.paid_at,
      created_at: payment.created_at,
    })),
    total,
    page: filters.page,
    limit: filters.limit,
    totalPages: Math.ceil(total / filters.limit),
  };
}

export interface InitiateSubscriptionEsewaResult {
  form_url: string;
  form_fields: Record<string, string>;
}

export interface VerifySubscriptionEsewaResult {
  payment_id: string;
  subscription_id: string;
  payment_status: string;
  subscription_status: string;
  verified: boolean;
}

export interface VerifyEsewaPaymentResult {
  payment_id: string;
  subscription_id: string;
  payment_status: string;
  subscription_status: string;
  verified: boolean;
}

function normalizeEsewaAmount(value: string): string {
  const normalized = value.replaceAll(',', '').trim();
  if (!/^\d+(\.\d{1,2})?$/.test(normalized)) {
    throw new AppError('VALIDATION_ERROR', 'Invalid amount in eSewa response', 400);
  }
  const [whole, fractional = ''] = normalized.split('.');
  return `${BigInt(whole ?? '0').toString()}.${fractional.padEnd(2, '0')}`;
}

function verifyEsewaSignature(payload: Record<string, unknown>): boolean {
  const fieldNames = payload.signed_field_names;
  const signature = payload.signature;
  if (typeof fieldNames !== 'string' || typeof signature !== 'string' || !env.ESEWA_SECRET_KEY) return false;

  const fields = fieldNames.split(',');
  if (
    new Set(fields).size !== fields.length ||
    fields.includes('signature') ||
    !['status', 'total_amount', 'transaction_uuid', 'product_code', 'signed_field_names'].every((field) => fields.includes(field))
  ) return false;

  const values: string[] = [];
  for (const field of fields) {
    const value = payload[field];
    if (typeof value !== 'string') return false;
    values.push(`${field}=${value}`);
  }

  const expected = createHmac('sha256', env.ESEWA_SECRET_KEY).update(values.join(',')).digest();
  const supplied = Buffer.from(signature, 'base64');
  return supplied.length === expected.length && timingSafeEqual(supplied, expected);
}

/**
 * Core eSewa payment verification logic (no auth required - for webhook use).
 * Returns payment verification result.
 */
export async function verifyEsewaPayment(
  callback: Record<string, unknown>,
): Promise<VerifyEsewaPaymentResult> {
  if (!env.ESEWA_SECRET_KEY || !env.ESEWA_PRODUCT_CODE) {
    throw new AppError('INTERNAL_ERROR', 'Platform eSewa not configured', 500);
  }

  // Verify signature
  if (!verifyEsewaSignature(callback)) {
    throw new AppError('FORBIDDEN', 'Invalid eSewa callback signature', 403);
  }

  const transactionUuid = callback.transaction_uuid;
  const productCode = callback.product_code;
  const callbackStatus = callback.status;
  const callbackAmount = callback.total_amount;

  if (
    typeof transactionUuid !== 'string' ||
    typeof productCode !== 'string' ||
    typeof callbackStatus !== 'string' ||
    typeof callbackAmount !== 'string' ||
    productCode !== env.ESEWA_PRODUCT_CODE
  ) {
    throw new AppError('VALIDATION_ERROR', 'eSewa callback does not match this platform', 400);
  }

  // Find payment by transaction UUID (webhook doesn't have org context, so search globally)
  const payment = await prisma.subscriptionPayment.findFirst({
    where: { transaction_uuid: transactionUuid, provider: 'esewa' },
    include: { subscription: { select: { current_period_end: true, plan_id: true, status: true, organization_id: true } } },
  });
  if (!payment) throw new AppError('NOT_FOUND', 'Subscription payment not found', 404);

  const expectedAmount = payment.amount.toFixed(2);
  if (normalizeEsewaAmount(callbackAmount) !== expectedAmount) {
    throw new AppError('VALIDATION_ERROR', 'eSewa callback amount does not match the payment', 400);
  }

  // Already paid - idempotent
  if (payment.status === 'paid') {
    return {
      payment_id: payment.id,
      subscription_id: payment.subscription_id,
      payment_status: payment.status,
      subscription_status: payment.subscription.status,
      verified: true,
    };
  }

  // Not pending or not COMPLETE
  if (payment.status !== 'pending' || callbackStatus !== 'COMPLETE') {
    return {
      payment_id: payment.id,
      subscription_id: payment.subscription_id,
      payment_status: payment.status,
      subscription_status: payment.subscription.status,
      verified: false,
    };
  }

  // Verify with eSewa status API
  const statusUrl = env.ESEWA_STATUS_URL ?? (env.ESEWA_TEST_MODE
    ? 'https://rc.esewa.com.np/api/epay/transaction/status/'
    : 'https://esewa.com.np/api/epay/transaction/status/');
  const url = new URL(statusUrl);
  url.searchParams.set('product_code', env.ESEWA_PRODUCT_CODE);
  url.searchParams.set('total_amount', expectedAmount);
  url.searchParams.set('transaction_uuid', transactionUuid);

  let response: Response;
  try {
    response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  } catch {
    throw new AppError('INTERNAL_ERROR', 'Could not verify payment status with eSewa', 502);
  }
  if (!response.ok) throw new AppError('INTERNAL_ERROR', 'Could not verify payment status with eSewa', 502);

  const statusData: unknown = await response.json();
  if (typeof statusData !== 'object' || statusData === null || Array.isArray(statusData)) {
    throw new AppError('INTERNAL_ERROR', 'eSewa returned an invalid status response', 502);
  }
  const checked = statusData as Record<string, unknown>;
  if (
    checked.product_code !== env.ESEWA_PRODUCT_CODE ||
    checked.transaction_uuid !== transactionUuid ||
    (typeof checked.total_amount !== 'number' && typeof checked.total_amount !== 'string') ||
    normalizeEsewaAmount(String(checked.total_amount)) !== expectedAmount
  ) {
    throw new AppError('VALIDATION_ERROR', 'eSewa status does not match the pending payment', 400);
  }
  if (checked.status !== 'COMPLETE') {
    return {
      payment_id: payment.id,
      subscription_id: payment.subscription_id,
      payment_status: payment.status,
      subscription_status: payment.subscription.status,
      verified: false,
    };
  }

  // Payment confirmed - update subscription
  const now = new Date();
  const updated = await prisma.$transaction(async (tx) => {
    const claimed = await tx.subscriptionPayment.updateMany({
      where: { id: payment.id, status: 'pending' },
      data: {
        status: 'paid',
        reference: String(checked.ref_id ?? callback.transaction_code ?? transactionUuid),
        provider_ref: checked.ref_id == null ? null : String(checked.ref_id),
        raw_callback: callback as Prisma.InputJsonValue,
        paid_at: now,
      },
    });

    if (claimed.count === 1) {
      const subscription = await tx.subscription.findUnique({
        where: { id: payment.subscription_id },
        select: { current_period_end: true, plan_id: true },
      });
      if (!subscription) throw new AppError('NOT_FOUND', 'Subscription not found', 404);
      const selectedPlanId = payment.plan_id ?? subscription.plan_id;
      const isPlanChange = selectedPlanId !== subscription.plan_id;
      const baseDate = !isPlanChange && subscription.current_period_end && subscription.current_period_end > now
        ? new Date(subscription.current_period_end)
        : now;
      const currentPeriodEnd = new Date(baseDate);
      currentPeriodEnd.setMonth(currentPeriodEnd.getMonth() + payment.period_months);
      await tx.subscription.update({
        where: { id: payment.subscription_id },
        data: {
          plan_id: selectedPlanId,
          status: 'active',
          trial_ends_at: null,
          current_period_end: currentPeriodEnd,
          grace_ends_at: null,
        },
      });
    }

    return tx.subscriptionPayment.findUniqueOrThrow({
      where: { id: payment.id },
      include: { subscription: { select: { status: true } } },
    });
  });

  return {
    payment_id: updated.id,
    subscription_id: updated.subscription_id,
    payment_status: updated.status,
    subscription_status: updated.subscription.status,
    verified: updated.status === 'paid',
  };
}

export async function verifySubscriptionEsewa(
  actor: StaffActor,
  encodedData: string,
): Promise<VerifySubscriptionEsewaResult> {
  if (!actor.organization_id) {
    throw new AppError('FORBIDDEN', 'User must belong to an organization', 403);
  }

  let callback: Record<string, unknown>;
  try {
    const parsed: unknown = JSON.parse(Buffer.from(encodedData, 'base64').toString('utf8'));
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) throw new Error('Invalid callback');
    callback = parsed as Record<string, unknown>;
  } catch {
    throw new AppError('VALIDATION_ERROR', 'Invalid eSewa callback data', 400);
  }

  // Use shared verification logic
  const result = await verifyEsewaPayment(callback);

  // Additional check: ensure payment belongs to user's organization
  const payment = await prisma.subscriptionPayment.findUnique({
    where: { id: result.payment_id },
    select: { organization_id: true },
  });
  if (!payment || payment.organization_id !== actor.organization_id) {
    throw new AppError('FORBIDDEN', 'Payment not found in your organization', 403);
  }

  return result;
}

/**
 * Initiates eSewa payment for a subscription renewal.
 * Computes amount from plan price, creates pending subscription payment, returns eSewa form fields.
 */
export async function initiateSubscriptionEsewa(
  actor: StaffActor,
  periodMonths: number,
  selectedPlanId?: string,
): Promise<InitiateSubscriptionEsewaResult> {
  if (!actor.organization_id) {
    throw new AppError('FORBIDDEN', 'User must belong to an organization', 403);
  }

  const productCode = env.ESEWA_PRODUCT_CODE;
  const secretKey = env.ESEWA_SECRET_KEY;
  if (!productCode || !secretKey) {
    throw new AppError('INTERNAL_ERROR', 'Platform eSewa not configured', 500);
  }

  // Get the organization's subscription
  const subscription = await prisma.subscription.findFirst({
    where: {
      organization_id: actor.organization_id,
      status: { in: ['trialing', 'active', 'grace', 'suspended'] },
    },
    orderBy: { created_at: 'desc' },
    include: { plan: true },
  });

  if (!subscription) {
    throw new AppError('NOT_FOUND', 'No active subscription found', 404);
  }

  const plan = selectedPlanId
    ? await prisma.plan.findFirst({
        where: { id: selectedPlanId, is_public: true, price_monthly: { gt: 0 } },
      })
    : subscription.plan;
  if (!plan) {
    throw new AppError('NOT_FOUND', 'Selected public paid plan not found', 404);
  }
  if (plan.price_monthly.lte(0)) {
    throw new AppError('VALIDATION_ERROR', 'A paid plan is required for eSewa checkout', 400);
  }

  // Check if subscription is in a state that allows renewal
  if (!['trialing', 'active', 'grace', 'suspended'].includes(subscription.status)) {
    throw new AppError('VALIDATION_ERROR', 'Subscription cannot be renewed in current state', 400);
  }

  // Cancel any stale pending payment for this subscription
  await prisma.subscriptionPayment.updateMany({
    where: {
      subscription_id: subscription.id,
      status: 'pending',
    },
    data: { status: 'cancelled' },
  });

  // Compute amount from plan price
  const monthlyPrice = plan.price_monthly;
  const amount = monthlyPrice.mul(periodMonths);

  // Generate transaction UUID
  const transactionUuid = `sub-${Date.now()}-${Math.random().toString(36).substring(2, 9)}`;

  // Create pending subscription payment
  await prisma.subscriptionPayment.create({
    data: {
      organization_id: actor.organization_id,
      subscription_id: subscription.id,
      plan_id: plan.id,
      amount,
      reference: '',
      status: 'pending',
      period_months: periodMonths,
      provider: 'esewa',
      transaction_uuid: transactionUuid,
    },
  });

  const formUrl = env.ESEWA_FORM_URL ?? (env.ESEWA_TEST_MODE
    ? 'https://rc-epay.esewa.com.np/api/epay/main/v2/form'
    : 'https://epay.esewa.com.np/api/epay/main/v2/form');
  const frontendUrl = env.FRONTEND_URL;
  const apiUrl = env.APP_URL ?? frontendUrl;

  // Prepare eSewa form fields
  const formFields = {
    amount: amount.toFixed(2),
    tax_amount: '0.00',
    total_amount: amount.toFixed(2),
    transaction_uuid: transactionUuid,
    product_code: productCode,
    product_service_charge: '0.00',
    product_delivery_charge: '0.00',
    success_url: `${frontendUrl}/payment/esewa/success`,
    failure_url: `${frontendUrl}/payment/esewa/failure`,
    callback_url: `${apiUrl}/subscription/payments/esewa/webhook`,
    signed_field_names: '',
    signature: '',
  };

  // Calculate signature
  const signedFieldNames = 'total_amount,transaction_uuid,product_code,callback_url';

  const signatureString = signedFieldNames
    .split(',')
    .map((field) => `${field}=${formFields[field as keyof typeof formFields]}`)
    .join(',');

  const signature = createHmac('sha256', secretKey)
    .update(signatureString)
    .digest('base64');

  formFields.signed_field_names = signedFieldNames;
  formFields.signature = signature;

  return {
    form_url: formUrl,
    form_fields: formFields,
  };
}
