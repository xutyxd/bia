import { vi } from 'vitest';

export function getTokenService() {
    return { introspect: vi.fn() };
}
