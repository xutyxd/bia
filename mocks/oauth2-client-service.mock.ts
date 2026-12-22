import { vi } from 'vitest';

export function getOAuth2ClientService() {
    return {
        list: vi.fn(),
        get: vi.fn(),
        create: vi.fn(),
        update: vi.fn(),
        delete: vi.fn(),
        rotateSecret: vi.fn(),
        revokeTokens: vi.fn(),
    };
}
