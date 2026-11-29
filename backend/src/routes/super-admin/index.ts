import { Router } from 'express';

import { authMiddleware } from '@/middlewares/auth';
import { requireSuperAdmin } from '@/middlewares/orgPermission';
import { superAdminOrgRouter } from '@/routes/super-admin/organization.routes';
import { superAdminPlanRouter } from '@/routes/super-admin/plan.routes';
import { superAdminSubscriptionRouter } from '@/routes/super-admin/subscription.routes';
import { superAdminLeadRouter } from '@/routes/super-admin/lead.routes';
import { superAdminStatsRouter } from '@/routes/super-admin/stats.routes';
import { superAdminNotificationRouter } from '@/routes/super-admin/notification.routes';

const superAdminRouter = Router();

// Authenticate and authorize once for every super-admin route
superAdminRouter.use(authMiddleware);
superAdminRouter.use(requireSuperAdmin());

superAdminRouter.use(superAdminOrgRouter);
superAdminRouter.use(superAdminPlanRouter);
superAdminRouter.use(superAdminSubscriptionRouter);
superAdminRouter.use(superAdminLeadRouter);
superAdminRouter.use(superAdminStatsRouter);
superAdminRouter.use(superAdminNotificationRouter);

export { superAdminRouter };
