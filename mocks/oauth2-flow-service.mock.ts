import { vi } from 'vitest';

export function getOAuth2FlowService() {
    return {
        getLogin: vi.fn(),
        login: vi.fn(),
        acceptLogin: vi.fn(),
        rejectLogin: vi.fn(),
        registrationUrl: vi.fn(),
        getConsent: vi.fn(),
        consent: vi.fn(),
        acceptConsent: vi.fn(),
        rejectConsent: vi.fn(),
        getLogout: vi.fn(),
        logout: vi.fn(),
        acceptLogout: vi.fn(),
        rejectLogout: vi.fn(),
    };
}
