import { getKratosSession, getOryError, IDENTITY_ID, SESSION_ID } from '@mocks/ory.mock';

import { PERMISSIONS } from '../consts/permissions.const';

import { AuthService } from './auth.service';

describe('AuthService', () => {
    const frontendApi = { toSession: vi.fn() };
    const ketoService = { check: vi.fn(), checkAll: vi.fn() };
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

    describe('AuthService can', () => {
        it('should not need the tuples of the area for administrators', async () => {
            ketoService.check.mockResolvedValue(true);

            await expect(service.can(IDENTITY_ID, 'clients:view')).resolves.toBe(true);
            expect(ketoService.checkAll).not.toHaveBeenCalled();
        });

        it.each([
            ['clients:view', 'read'],
            ['clients:manage', 'update'],
            ['clients:grant', 'share'],
        ] as const)('should check %s as %s on the area', async (permission, relation) => {
            ketoService.check.mockResolvedValue(false);
            ketoService.checkAll.mockResolvedValue([true]);

            await expect(service.can(IDENTITY_ID, permission)).resolves.toBe(true);
            expect(ketoService.checkAll).toHaveBeenCalledWith([
                { namespace: 'Resource', object: 'bia/clients', relation, subjectId: IDENTITY_ID },
            ]);
        });

        it.each([
            [[false, true], true],
            [[false, false], false],
        ])('should be enough with any of several permissions (%j)', async (answers, expected) => {
            ketoService.check.mockResolvedValue(false);
            ketoService.checkAll.mockResolvedValue(answers);

            await expect(service.can(IDENTITY_ID, ['clients:grant', 'keys:grant'])).resolves.toBe(expected);
        });

        it('should throw when Keto fails', async () => {
            ketoService.check.mockRejectedValue(new Error('Keto is down'));

            await expect(service.can(IDENTITY_ID, 'clients:view')).rejects.toThrow();
        });
    });

    describe('AuthService permissions', () => {
        it('should give every permission to administrators', async () => {
            ketoService.check.mockResolvedValue(true);

            await expect(service.permissions(IDENTITY_ID)).resolves.toStrictEqual({
                admin: true,
                permissions: PERMISSIONS,
            });
        });

        it('should give the rest only what Keto allows', async () => {
            ketoService.check.mockResolvedValue(false);
            ketoService.checkAll.mockResolvedValue(PERMISSIONS.map((permission) => permission === 'keys:view'));

            await expect(service.permissions(IDENTITY_ID)).resolves.toStrictEqual({
                admin: false,
                permissions: ['keys:view'],
            });
        });
    });

    describe('AuthService covers', () => {
        const run = (mine: string[] | 'admin', other: string[] | 'admin') => {
            const of = (id: string) => (id === 'me' ? mine : other);
            ketoService.check.mockImplementation(async ({ subjectId }) => of(subjectId) === 'admin');
            ketoService.checkAll.mockImplementation(async ([{ subjectId }]) =>
                PERMISSIONS.map((permission) => of(subjectId).includes(permission)),
            );

            return service.covers('me', 'other');
        };

        it('should cover itself', async () => {
            await expect(service.covers('me', 'me')).resolves.toBe(true);
        });

        it.each([
            ['admin', 'admin', true],
            ['admin', ['keys:view'], true],
            [['identities:manage'], [], true],
            [['identities:manage', 'keys:view'], ['keys:view'], true],
            [['identities:manage'], ['keys:view'], false],
            [['identities:manage'], ['identities:manage', 'identities:grant'], false],
            [PERMISSIONS, 'admin', false],
        ] as [string[] | 'admin', string[] | 'admin', boolean][])(
            'should compare %j with %j',
            async (mine, other, expected) => {
                await expect(run(mine, other)).resolves.toBe(expected);
            },
        );
    });
});
