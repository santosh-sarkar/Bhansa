import { createHmac } from 'node:crypto';

import { afterEach, beforeAll, describe, expect, it, jest } from '@jest/globals';

import { createApp } from '@/app';
import { prisma } from '@/lib/prisma';
import { createSubscription } from '../../helpers/tenant';
import { createSession, createTestTenant, tenantApi, type TenantApi } from '../../helpers/tenant';

const app = createApp();
const initiatePath = '/api/v1/subscription/payments/esewa/initiate';
const verifyPath = '/api/v1/subscription/payments/esewa/verify';
const periodEnd = new Date('2027-01-15T00:00:00.000Z');

interface RenewalContext {
  api: TenantApi;
  subscriptionId: string;
  transactionUuid: string;
  amount: string;
  formFields: Record<string, string>;
}

async function createRenewal(): Promise<RenewalContext> {
  const tenant = await createTestTenant(`eSewa-${Date.now()}`);
  const plan = await prisma.plan.update({
    where: { code: 'single' },
    data: { price_monthly: '1200.00' },
  });
  const subscription = await createSubscription(tenant.organization.id, 'active', {
    current_period_end: periodEnd,
  });
  const session = await createSession(tenant.users.owner, tenant.outlet.id);
  const api = tenantApi(app, session);
  const initiation = await api.post(initiatePath, { period_months: 1 });

  expect(initiation.status).toBe(200);
  expect(initiation.body.data.form_fields.total_amount).toBe(plan.price_monthly.toFixed(2));

  return {
    api,
    subscriptionId: subscription.id,
    transactionUuid: initiation.body.data.form_fields.transaction_uuid as string,
    amount: plan.price_monthly.toFixed(2),
    formFields: initiation.body.data.form_fields as Record<string, string>,
  };
}

function encodeSignedCallback(transactionUuid: string, amount: string): string {
  const productCode = process.env.ESEWA_PRODUCT_CODE;
  const secret = process.env.ESEWA_SECRET_KEY;
  if (!productCode || !secret) throw new Error('Test eSewa credentials are not configured');
  const signedFieldNames = 'transaction_code,status,total_amount,transaction_uuid,product_code,signed_field_names';

  const callback: Record<string, string> = {
    transaction_code: 'test-reference',
    status: 'COMPLETE',
    total_amount: amount,
    transaction_uuid: transactionUuid,
    product_code: productCode,
    signed_field_names: signedFieldNames,
  };
  const signatureInput = signedFieldNames
    .split(',')
    .map((field) => `${field}=${callback[field]}`)
    .join(',');
  callback.signature = createHmac('sha256', secret).update(signatureInput).digest('base64');
  return Buffer.from(JSON.stringify(callback)).toString('base64');
}

function mockEsewaStatus(
  transactionUuid: string,
  totalAmount: string,
  status: string,
) {
  const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue(
    new Response(JSON.stringify({
      product_code: process.env.ESEWA_PRODUCT_CODE,
      transaction_uuid: transactionUuid,
      total_amount: totalAmount,
      status,
      ref_id: status === 'COMPLETE' ? 'status-reference' : null,
    }), { status: 200, headers: { 'Content-Type': 'application/json' } }),
  );
  return fetchMock;
}

describe('subscription eSewa payment', () => {
  beforeAll(async () => {
    await prisma.plan.update({ where: { code: 'single' }, data: { price_monthly: '1200.00' } });
  });

  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('creates a pending payment with the documented signed field order', async () => {
    const renewal = await createRenewal();
    const payment = await prisma.subscriptionPayment.findUniqueOrThrow({
      where: { transaction_uuid: renewal.transactionUuid },
    });

    expect(renewal.transactionUuid).toMatch(/^sub-[a-zA-Z0-9-]+$/);
    expect(renewal.formFields.signed_field_names).toBe('total_amount,transaction_uuid,product_code');
    const requestSignatureInput = renewal.formFields.signed_field_names!
      .split(',')
      .map((field) => `${field}=${renewal.formFields[field]}`)
      .join(',');
    expect(renewal.formFields.signature).toBe(
      createHmac('sha256', process.env.ESEWA_SECRET_KEY ?? '').update(requestSignatureInput).digest('base64'),
    );
    expect(payment.status).toBe('pending');
    expect(payment.amount.toFixed(2)).toBe(renewal.amount);
  });

  it('verifies eSewa status and extends the subscription once, including duplicate callbacks', async () => {
    const renewal = await createRenewal();
    const callback = encodeSignedCallback(renewal.transactionUuid, renewal.amount);
    const fetchMock = mockEsewaStatus(renewal.transactionUuid, renewal.amount, 'COMPLETE');

    const first = await renewal.api.post(verifyPath, { data: callback });
    const duplicate = await renewal.api.post(verifyPath, { data: callback });

    expect(first.status).toBe(200);
    expect(first.body.data).toMatchObject({
      subscription_id: renewal.subscriptionId,
      payment_status: 'paid',
      subscription_status: 'active',
      verified: true,
    });
    expect(duplicate.body.data.verified).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    const updatedPayment = await prisma.subscriptionPayment.findUniqueOrThrow({
      where: { transaction_uuid: renewal.transactionUuid },
    });
    const updatedSubscription = await prisma.subscription.findUniqueOrThrow({
      where: { id: renewal.subscriptionId },
    });
    expect(updatedPayment.status).toBe('paid');
    expect(updatedPayment.provider_ref).toBe('status-reference');
    expect(updatedSubscription.current_period_end?.toISOString()).toBe('2027-02-15T00:00:00.000Z');
  });

  it('rejects a callback with an invalid signature without changing the pending payment', async () => {
    const renewal = await createRenewal();
    const invalidCallback = JSON.parse(Buffer.from(encodeSignedCallback(renewal.transactionUuid, renewal.amount), 'base64').toString('utf8')) as Record<string, string>;
    invalidCallback.total_amount = '1.00';
    const data = Buffer.from(JSON.stringify(invalidCallback)).toString('base64');
    const fetchMock = jest.spyOn(global, 'fetch');

    const response = await renewal.api.post(verifyPath, { data });
    const payment = await prisma.subscriptionPayment.findUniqueOrThrow({
      where: { transaction_uuid: renewal.transactionUuid },
    });

    expect(response.status).toBe(403);
    expect(payment.status).toBe('pending');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('rejects a correctly signed callback when its amount does not match the payment', async () => {
    const renewal = await createRenewal();
    const wrongAmountCallback = encodeSignedCallback(renewal.transactionUuid, '1.00');
    const fetchMock = jest.spyOn(global, 'fetch');

    const response = await renewal.api.post(verifyPath, { data: wrongAmountCallback });
    const payment = await prisma.subscriptionPayment.findUniqueOrThrow({
      where: { transaction_uuid: renewal.transactionUuid },
    });

    expect(response.status).toBe(400);
    expect(payment.status).toBe('pending');
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('leaves a payment pending while eSewa reports a non-complete status', async () => {
    const renewal = await createRenewal();
    const callback = encodeSignedCallback(renewal.transactionUuid, renewal.amount);
    mockEsewaStatus(renewal.transactionUuid, renewal.amount, 'PENDING');

    const response = await renewal.api.post(verifyPath, { data: callback });
    const payment = await prisma.subscriptionPayment.findUniqueOrThrow({
      where: { transaction_uuid: renewal.transactionUuid },
    });
    const subscription = await prisma.subscription.findUniqueOrThrow({
      where: { id: renewal.subscriptionId },
    });

    expect(response.body.data).toMatchObject({ verified: false, payment_status: 'pending' });
    expect(payment.status).toBe('pending');
    expect(subscription.current_period_end?.toISOString()).toBe(periodEnd.toISOString());
  });

  it('rejects a payment callback for another organization', async () => {
    const renewal = await createRenewal();
    const otherTenant = await createTestTenant('eSewa-other-tenant');
    await createSubscription(otherTenant.organization.id, 'active');
    const otherSession = await createSession(otherTenant.users.owner, otherTenant.outlet.id);
    const otherApi = tenantApi(app, otherSession);

    const response = await otherApi.post(verifyPath, {
      data: encodeSignedCallback(renewal.transactionUuid, renewal.amount),
    });

    expect(response.status).toBe(404);
  });
});
