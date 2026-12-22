import { vi } from 'vitest';

export function getFlowService() {
    return {
        get: vi.fn(),
        error: vi.fn(),
        startUrl: vi.fn(),
        logoutUrl: vi.fn(),
    };
}
