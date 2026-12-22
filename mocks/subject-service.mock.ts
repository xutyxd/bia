import { vi } from 'vitest';

export function getSubjectService() {
    return { listConsents: vi.fn(), revokeConsents: vi.fn(), revokeLoginSessions: vi.fn() };
}
