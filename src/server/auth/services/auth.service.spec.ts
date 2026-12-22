import { getKratosSession, getOryError, IDENTITY_ID, SESSION_ID } from '@mocks/ory.mock';

import { AuthService } from './auth.service';

describe('AuthService', () => {
    const frontendApi = { toSession: vi.fn() };
    const ketoService = { check: vi.fn() };
    const service = new AuthService({ ketoApplication: 'bia' }, frontendApi, ketoService);

    describe('AuthService session', () => {
        it('should not ask Kratos without cookie', async () => {
            await expect(service.session()).resolves.toBeUndefined();
            expect(frontendApi.toSession).not.toHaveBeenCalled();
        });

        it('should return undefined when the session is not valid', async () => {
            frontendApi.toSession.mockRejectedValue(getOryError(401));

            await expect(service.session('cookie')).resolves.toBeUndefined();
        });

        it('should return undefined when the session is not active', async () => {
            frontendApi.toSession.mockResolvedValue(getKratosSession({ active: false }));

            await expect(service.session('cookie')).resolves.toBeUndefined();
        });

        it('should throw when Kratos fails', async () => {
            frontendApi.toSession.mockRejectedValue(getOryError(500));

            await expect(service.session('cookie')).rejects.toThrow();
        });

        it('should return the session with its identity', async () => {
            frontendApi.toSession.mockResolvedValue(getKratosSession());

            const session = await service.session('cookie');

            expect(session?.id).toBe(SESSION_ID);
            expect(session?.identity.id).toBe(IDENTITY_ID);
            expect(session?.identity.traits).toStrictEqual({ email: 'ada@example.com', username: 'ada' });
            expect(frontendApi.toSession).toHaveBeenCalledWith({ cookie: 'cookie' });
        });
    });

    describe('AuthService isAdmin', () => {
        it('should check the permission on this application', async () => {
            ketoService.check.mockResolvedValue(true);

            await expect(service.isAdmin(IDENTITY_ID)).resolves.toBe(true);
            expect(ketoService.check).toHaveBeenCalledWith({
                namespace: 'Application',
                object: 'bia',
                relation: 'configure',
                subjectId: IDENTITY_ID,
            });
        });
    });
});
