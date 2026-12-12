import { describe, expect, it, vi } from 'vitest';

vi.mock('../../api/accountApi', () => ({
  accountApi: {
    getProfile: vi.fn(async () => ({
      data: { isSuccess: true, data: { fullName: 'Ada Member', email: 'ada@example.test', profilePictureUrl: null, createdOn: '2026-01-02T00:00:00Z' } },
    })),
  },
}));
vi.mock('../../context/useAuthContext', () => ({ useAuth: () => ({ isAuthenticated: true }) }));

import { MY_PROFILE_KEY, myProfileQuery } from '../useMyProfile';
import { routeQueryMap } from '../../utils/routeQueryMap';

describe('my profile cache entry (AUTH-011)', () => {
  it('stores the full profile, not one field', async () => {
    const profile = await myProfileQuery.queryFn();
    expect(profile.fullName).toBe('Ada Member');
    expect(profile.createdOn).toBeDefined();
  });

  it('the dashboard prefetch uses the same key and loader', async () => {
    const entry = routeQueryMap.find((e) => e.pattern === '/dashboard')!;
    const [query] = entry.getQueries({});
    expect(query.queryKey).toEqual([...MY_PROFILE_KEY]);
    const value = (await (query.queryFn as () => Promise<{ fullName: string }>)());
    expect(value.fullName).toBe('Ada Member');
  });
});
