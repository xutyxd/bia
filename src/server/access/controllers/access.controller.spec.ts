import { getAccessService } from '@mocks/access-service.mock';
import { getAuthService, getCurrentSession } from '@mocks/auth-service.mock';
import { getOryErrorService } from '@mocks/ory-error-service.mock';
import { getOryError } from '@mocks/ory.mock';
import { getRequest } from '@mocks/request.mock';
import { getResponse } from '@mocks/response.mock';

import { Permission, RelationTuple } from '../../../package';

import { PERMISSIONS } from '../../auth/consts/permissions.const';

import { UnknownProfileError } from '../errors/unknown-profile.error';

import { AccessController } from './access.controller';

const VIEWER: RelationTuple = {
    namespace: 'Resource',
    object: 'bia/clients',
    relation: 'viewers_user',
    subjectId: 'bea',
};
const OWNER: RelationTuple = { ...VIEWER, relation: 'owners_user' };
const insert = (tuple: RelationTuple) => ({ action: 'insert' as const, tuple });
const remove = (tuple: RelationTuple) => ({ action: 'delete' as const, tuple });

describe('AccessController', () => {
    const accessService = getAccessService();
    const authService = getAuthService();
    const controller = new AccessController(
        accessService,
        authService,
        { ketoApplication: 'bia' },
        getOryErrorService(),
    );

    const as = (permissions: Permission[] | 'admin') =>
        authService.permissions.mockResolvedValue(
            permissions === 'admin' ? { admin: true, permissions: PERMISSIONS } : { admin: false, permissions },
        );
    const answer = () => getResponse({ session: getCurrentSession() });

    beforeEach(() => {
        Object.values(accessService).forEach((mock) => mock.mockReset());
    });

    describe('AccessController get', () => {
        it('should give everything to administrators', async () => {
            as('admin');

            await controller.get(getRequest(), answer());

            expect(accessService.get).toHaveBeenCalledWith(undefined);
        });

        it('should give the rest only the areas they can grant', async () => {
            as(['clients:view', 'clients:manage', 'clients:grant', 'keys:view']);

            await controller.get(getRequest(), answer());

            expect(accessService.get).toHaveBeenCalledWith(['clients']);
        });

        it('should answer the error of Keto', async () => {
            as('admin');
            accessService.get.mockRejectedValue(new Error('Keto is down'));
            const response = answer();

            await controller.get(getRequest(), response);

            expect(response.status).toHaveBeenCalledWith(500);
        });
    });

    describe('AccessController search', () => {
        it('should search', async () => {
            accessService.search.mockResolvedValue([]);
            const response = answer();

            await controller.search(getRequest({ query: { search: 'ada' } }), response);

            expect(accessService.search).toHaveBeenCalledWith('ada');
            expect(response.status).toHaveBeenCalledWith(200);
        });

        it('should answer the error of Kratos', async () => {
            accessService.search.mockRejectedValue(getOryError(400));
            const response = answer();

            await controller.search(getRequest({ query: { search: 'ada' } }), response);

            expect(response.status).toHaveBeenCalledWith(400);
        });
    });

    describe('AccessController update', () => {
        const run = async (body: object) => {
            const response = answer();
            await controller.update(getRequest({ params: { identityId: 'bea' }, body }), response);

            return response;
        };

        it('should let who can grant an area give it, and write it down', async () => {
            as(['clients:grant']);
            accessService.planIdentity.mockResolvedValue([insert(VIEWER)]);

            const response = await run({ levels: { clients: 'view' } });

            expect(accessService.planIdentity).toHaveBeenCalledWith('bea', { levels: { clients: 'view' } });
            expect(accessService.apply).toHaveBeenCalledWith([insert(VIEWER)]);
            expect(response.status).toHaveBeenCalledWith(204);
            expect(response.locals['audit']).toStrictEqual([
                {
                    action: 'tuple.create',
                    tuple_namespace: 'Resource',
                    tuple_object: 'bia/clients',
                    tuple_relation: 'viewers_user',
                    tuple_subject: 'bea',
                },
            ]);
        });

        it.each([
            ['naming who grants it', [insert(OWNER)]],
            ['taking it from who grants it', [remove(OWNER), insert(VIEWER)]],
            ['another area', [insert(VIEWER), insert({ ...VIEWER, object: 'bia/keys' })]],
        ])('should not change anything when it includes %s', async (_name, changes) => {
            as(['clients:grant', 'keys:manage']);
            accessService.planIdentity.mockResolvedValue(changes);

            const response = await run({ levels: {} });

            expect(response.status).toHaveBeenCalledWith(403);
            expect(accessService.apply).not.toHaveBeenCalled();
            // What was tried is also written
            expect(response.locals['audit']).toHaveLength(changes.length);
        });

        it('should not let who is not an administrator give profiles', async () => {
            as(PERMISSIONS);

            const response = await run({ profiles: [] });

            expect(response.status).toHaveBeenCalledWith(403);
            expect(accessService.planIdentity).not.toHaveBeenCalled();
        });

        it('should let administrators do everything', async () => {
            as('admin');
            accessService.planIdentity.mockResolvedValue([insert(OWNER)]);

            const response = await run({ levels: { clients: 'grant' }, profiles: ['support'] });

            expect(response.status).toHaveBeenCalledWith(204);
        });

        it.each([
            [new UnknownProfileError('support'), 400],
            [getOryError(404), 404],
        ])('should answer the error %s', async (error, status) => {
            as('admin');
            accessService.planIdentity.mockRejectedValue(error);

            const response = await run({ profiles: ['support'] });

            expect(response.status).toHaveBeenCalledWith(status);
        });
    });

    describe('AccessController saveProfile', () => {
        const run = async (levels: object) => {
            const response = answer();
            await controller.saveProfile(getRequest({ params: { profile: 'support' }, body: { levels } }), response);

            return response;
        };

        it.each([[{}], [{ clients: 'none' }]])('should reject a profile that gives nothing (%j)', async (levels) => {
            const response = await run(levels);

            expect(response.status).toHaveBeenCalledWith(400);
            expect(accessService.planProfile).not.toHaveBeenCalled();
        });

        it('should save it', async () => {
            accessService.planProfile.mockResolvedValue([insert(VIEWER)]);

            const response = await run({ clients: 'view' });

            expect(accessService.planProfile).toHaveBeenCalledWith('support', { clients: 'view' });
            expect(accessService.apply).toHaveBeenCalledWith([insert(VIEWER)]);
            expect(response.status).toHaveBeenCalledWith(204);
        });

        it('should answer the error of Keto', async () => {
            accessService.planProfile.mockRejectedValue(new Error('Keto is down'));

            expect((await run({ clients: 'view' })).status).toHaveBeenCalledWith(500);
        });
    });

    describe('AccessController deleteProfile', () => {
        const run = async () => {
            const response = answer();
            await controller.deleteProfile(getRequest({ params: { profile: 'support' } }), response);

            return response;
        };

        it('should delete it', async () => {
            accessService.planProfileDeletion.mockResolvedValue([remove(VIEWER)]);

            const response = await run();

            expect(accessService.apply).toHaveBeenCalledWith([remove(VIEWER)]);
            expect(response.locals['audit']).toHaveLength(1);
            expect(response.status).toHaveBeenCalledWith(204);
        });

        it('should answer the error of Keto', async () => {
            accessService.planProfileDeletion.mockRejectedValue(new Error('Keto is down'));

            expect((await run()).status).toHaveBeenCalledWith(500);
        });
    });

    describe('AccessController routes', () => {
        it('should leave the profiles to administrators', () => {
            const open = controller.routes.filter(({ permission }) => permission).map(({ path }) => path);

            expect(open).toStrictEqual(['', '/identities', '/identities/:identityId']);
        });
    });
});
