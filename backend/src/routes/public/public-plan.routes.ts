import { Router } from 'express';

import { listPublicPlansController } from '@/controllers/public/public-plan.controller';

const publicPlanRouter = Router();

publicPlanRouter.get('/plans', listPublicPlansController);

export { publicPlanRouter };
