import type { RequestHandler } from 'express';

import { listPublicPlans } from '@/services/plans/catalog.service';
import { sendSuccess } from '@/utils/response';

export const listPublicPlansController: RequestHandler = async (_req, res, next) => {
  try {
    const plans = await listPublicPlans();
    sendSuccess(res, { plans });
  } catch (error) {
    next(error);
  }
};
