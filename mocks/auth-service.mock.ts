import { vi } from 'vitest';

import { ICurrentSession } from '../src/server/auth';

import { getSession } from './identity.mock';

export function getAuthService() {
    return { session: vi.fn(), isAdmin: vi.fn(), can: vi.fn(), permissions: vi.fn(), covers: vi.fn() };
}

/** Session of the request, as ValidateSession leaves it */
export function getCurrentSession(overrides: Partial<ICurrentSession> = {}): ICurrentSession {
    return { ...(getSession() as ICurrentSession), ...overrides };
}
