import { Router, type RequestHandler } from 'express';
import type { ProfileController } from '../controllers/ProfileController.js';
import { validateBody } from '../middleware/validate.js';
import { updateProfileSchema } from '../validators/graphSchemas.js';

export function createProfileRouter(
  authMiddleware: RequestHandler,
  profileController: ProfileController
): Router {
  const router = Router();

  router.use(authMiddleware);
  router.get('/', profileController.getProfile);
  router.patch('/', validateBody(updateProfileSchema), profileController.updateProfile);

  return router;
}
