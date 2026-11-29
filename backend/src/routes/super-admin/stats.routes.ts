import { Router } from 'express';

import { getPlatformStatsController } from '@/controllers/super-admin/stats.controller';

const superAdminStatsRouter = Router();

// Get platform stats
superAdminStatsRouter.get('/stats', getPlatformStatsController);

export { superAdminStatsRouter };
