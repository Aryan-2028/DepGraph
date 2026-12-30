import type { ProfileDTO, UpdateProfileInput } from '@depgraph/shared';
import type { AuthContext, IProfileRepository } from '../interfaces/IRepositories.js';

export class ProfileService {
  constructor(private readonly profileRepo: IProfileRepository) {}

  async getProfile(auth: AuthContext): Promise<ProfileDTO> {
    return this.profileRepo.getOwnProfile(auth);
  }

  async updateProfile(auth: AuthContext, input: UpdateProfileInput): Promise<ProfileDTO> {
    return this.profileRepo.updateOwnProfile(auth, input);
  }
}
