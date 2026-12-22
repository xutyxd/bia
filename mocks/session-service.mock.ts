import { vi } from 'vitest';

export function getSessionService() {
    return {
        list: vi.fn(),
        listByIdentity: vi.fn(),
        revoke: vi.fn(),
        revokeByIdentity: vi.fn(),
    };
}
