import { useQuery } from '@tanstack/react-query';
import { accountApi } from '../api/accountApi';
import { useAuth } from '../context/useAuthContext';

/** The one cache entry for the signed-in member's profile (AUTH-011). Invalidate with this key. */
export const MY_PROFILE_KEY = ['myProfile'] as const;

export type MyProfile = NonNullable<Awaited<ReturnType<typeof accountApi.getProfile>>['data']['data']>;

/** Shared by the hook and the route prefetcher, so the cache always holds the full profile. */
export const myProfileQuery = {
  queryKey: MY_PROFILE_KEY,
  queryFn: async (): Promise<MyProfile> => {
    const res = await accountApi.getProfile();
    if (!res.data.isSuccess || !res.data.data) throw new Error('Could not load profile');
    return res.data.data;
  },
};

/**
 * The full profile of the signed-in member. Pass `select` to read one field
 * (e.g. the Navbar's picture) without storing a different shape under the same key.
 */
export function useMyProfile<T = MyProfile>(select?: (profile: MyProfile) => T) {
  const { isAuthenticated } = useAuth();
  return useQuery({ ...myProfileQuery, select, enabled: isAuthenticated });
}
