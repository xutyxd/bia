import { vi } from 'vitest';

export function getIdentityService() {
    return {
        list: vi.fn(),
        get: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
        recoveryCode: vi.fn(),
    };
}
