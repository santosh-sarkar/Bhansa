import { Router } from 'express';

import { getSuperAdminUnreadCountController } from '@/controllers/super-admin/notification.controller';

const superAdminNotificationRouter = Router();

// Get unread notification count for super admin
superAdminNotificationRouter.get(
  '/notifications/unread-count',
  getSuperAdminUnreadCountController,
);

export { superAdminNotificationRouter };
