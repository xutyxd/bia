import { vi } from 'vitest';

/** Client of the API without server. Every call answers undefined until the test says otherwise */
export function getAuthApi() {
    return {
        healthCheck: vi.fn().mockResolvedValue({}),
        me: { get: vi.fn(), sessions: vi.fn(), revokeSession: vi.fn(), revokeOtherSessions: vi.fn() },
        selfService: { flow: vi.fn(), error: vi.fn() },
        oauth2: {
            login: { get: vi.fn(), accept: vi.fn(), reject: vi.fn() },
            consent: { get: vi.fn(), accept: vi.fn(), reject: vi.fn() },
            logout: { get: vi.fn(), accept: vi.fn(), reject: vi.fn() },
        },
        admin: {
            kratos: {
                identities: {
                    list: vi.fn(),
                    get: vi.fn(),
                    create: vi.fn(),
                    update: vi.fn(),
                    delete: vi.fn(),
                    createRecoveryCode: vi.fn(),
                    sessions: vi.fn(),
                    revokeSessions: vi.fn(),
                },
                sessions: { list: vi.fn(), revoke: vi.fn() },
                messages: { list: vi.fn() },
                schemas: { list: vi.fn() },
            },
            hydra: {
                clients: {
                    list: vi.fn(),
                    get: vi.fn(),
                    create: vi.fn(),
                    update: vi.fn(),
                    delete: vi.fn(),
                    rotateSecret: vi.fn(),
                    revokeTokens: vi.fn(),
                },
                subjects: { consents: vi.fn(), revokeConsents: vi.fn(), revokeLoginSessions: vi.fn() },
                keys: { list: vi.fn(), create: vi.fn(), delete: vi.fn() },
                trustedIssuers: { list: vi.fn(), get: vi.fn(), create: vi.fn(), delete: vi.fn() },
                tokens: { introspect: vi.fn() },
            },
            keto: {
                relationTuples: { list: vi.fn(), create: vi.fn(), patch: vi.fn(), delete: vi.fn() },
                check: vi.fn(),
                checkBatch: vi.fn(),
                graph: vi.fn(),
                expand: vi.fn(),
                namespaces: vi.fn(),
            },
            access: {
                get: vi.fn(),
                search: vi.fn(),
                update: vi.fn(),
                saveProfile: vi.fn(),
                deleteProfile: vi.fn(),
            },
        },
    };
}
