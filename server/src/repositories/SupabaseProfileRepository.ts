import type { ProfileDTO, UpdateProfileInput } from '@depgraph/shared';
import { createSupabaseUserClient } from '../config/supabase.js';
import type { AuthContext, IProfileRepository } from '../interfaces/IRepositories.js';
import { DatabaseError } from '../models/ApiErrors.js';

interface ProfileRow {
  id: string;
  display_name: string;
  created_at: string;
  updated_at: string;
}

function mapProfileRow(row: ProfileRow, email: string | null): ProfileDTO {
  return {
    id: row.id,
    displayName: row.display_name,
    email,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export class SupabaseProfileRepository implements IProfileRepository {
  async getOwnProfile(auth: AuthContext): Promise<ProfileDTO> {
    const supabase = createSupabaseUserClient(auth.accessToken);

    const { data, error } = await supabase
      .from('profiles')
      .select('id, display_name, created_at, updated_at')
      .eq('id', auth.userId)
      .maybeSingle();

    if (error) {
      throw new DatabaseError(`Failed to load profile: ${error.message}`);
    }

    if (data) {
      return mapProfileRow(data as ProfileRow, auth.email ?? null);
    }

    // Backfill profile if the auth user was created before the trigger existed.
    const defaultName = auth.email ? auth.email.split('@')[0] : 'Developer';
    const { data: created, error: insertError } = await supabase
      .from('profiles')
      .insert({ id: auth.userId, display_name: defaultName })
      .select('id, display_name, created_at, updated_at')
      .single();

    if (insertError || !created) {
      throw new DatabaseError(`Failed to initialize profile: ${insertError?.message ?? 'Unknown'}`);
    }

    return mapProfileRow(created as ProfileRow, auth.email ?? null);
  }

  async updateOwnProfile(auth: AuthContext, input: UpdateProfileInput): Promise<ProfileDTO> {
    const supabase = createSupabaseUserClient(auth.accessToken);

    const { data, error } = await supabase
      .from('profiles')
      .upsert(
        {
          id: auth.userId,
          display_name: input.displayName.trim(),
        },
        { onConflict: 'id' }
      )
      .select('id, display_name, created_at, updated_at')
      .single();

    if (error || !data) {
      throw new DatabaseError(`Failed to update profile: ${error?.message ?? 'Unknown error'}`);
    }

    return mapProfileRow(data as ProfileRow, auth.email ?? null);
  }
}
