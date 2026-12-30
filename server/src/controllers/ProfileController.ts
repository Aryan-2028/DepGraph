import type { NextFunction, Response } from 'express';
import type { AuthenticatedRequest } from '../middleware/auth.js';
import type { ProfileService } from '../services/ProfileService.js';

export class ProfileController {
  constructor(private readonly profileService: ProfileService) {}

  getProfile = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const profile = await this.profileService.getProfile(req.auth!);
      res.json({ success: true, data: profile });
    } catch (err) {
      next(err);
    }
  };

  updateProfile = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ): Promise<void> => {
    try {
      const profile = await this.profileService.updateProfile(req.auth!, req.body);
      res.json({ success: true, data: profile });
    } catch (err) {
      next(err);
    }
  };
}
