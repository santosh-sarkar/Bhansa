import { z } from 'zod';

import { registry } from '@/swagger';
import { errorResponse, successResponse } from '@/swagger/schemas/common';

const publicPlanSchema = z.object({
  id: z.string().uuid(),
  code: z.string(),
  name: z.string(),
  price_monthly: z.string(),
  currency: z.string(),
  max_outlets: z.number().int(),
  max_staff: z.number().int().nullable(),
  max_menu_items: z.number().int().nullable(),
  multi_outlet_enabled: z.boolean(),
  features: z.record(z.string(), z.unknown()),
});

registry.registerPath({
  method: 'get',
  path: '/api/v1/public/plans',
  tags: ['Public'],
  summary: 'List publicly available paid plans',
  description: 'Returns plans marked public with a positive monthly price, ordered by price.',
  responses: {
    200: successResponse('Public plans', z.object({ plans: z.array(publicPlanSchema) })),
    500: errorResponse('Unable to load plans'),
  },
});
