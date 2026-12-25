import { vi } from 'vitest';

export function getAccessService() {
    return {
        get: vi.fn(),
        search: vi.fn(),
        planIdentity: vi.fn(),
        planProfile: vi.fn(),
        planProfileDeletion: vi.fn(),
        apply: vi.fn(),
    };
}
