import { vi } from 'vitest';

export function getJsonWebKeyService() {
    return { listSets: vi.fn(), create: vi.fn(), delete: vi.fn() };
}
