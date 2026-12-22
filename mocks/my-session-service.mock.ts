import { vi } from 'vitest';

export function getMySessionService() {
    return { listOthers: vi.fn(), revokeOthers: vi.fn(), revoke: vi.fn() };
}
