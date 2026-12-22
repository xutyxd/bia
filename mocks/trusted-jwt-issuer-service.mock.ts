import { vi } from 'vitest';

export function getTrustedJwtIssuerService() {
    return { list: vi.fn(), get: vi.fn(), create: vi.fn(), delete: vi.fn() };
}
