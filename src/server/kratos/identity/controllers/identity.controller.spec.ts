import { getIdentity } from '@mocks/identity.mock';
import { getIdentityService } from '@mocks/identity-service.mock';
import { getOryErrorService } from '@mocks/ory-error-service.mock';
import { getOryError } from '@mocks/ory.mock';
import { getRequest } from '@mocks/request.mock';
import { getResponse } from '@mocks/response.mock';

import { IIdentityRecoveryCodeController, IIdentitySessionsController } from '../interfaces';

import { IdentityController } from './identity.controller';

describe('IdentityController', () => {
    const identityService = getIdentityService();
    const validateTarget = { handle: vi.fn() };
    const controller = new IdentityController(
        identityService,
        {} as IIdentityRecoveryCodeController,
        {} as IIdentitySessionsController,
        validateTarget,
        getOryErrorService(),
    );
    /** Response with the session of an administrator */
    const getAdminResponse = () => getResponse({ session: { identity: { id: 'admin', traits: {} } } });

    describe('IdentityController instance', () => {
        it('should protect who can do more from being changed or deleted', () => {
            const protectedMethods = controller.routes
                .filter(({ middlewares }) => middlewares?.before?.includes(validateTarget))
                .map(({ method }) => method);

            expect(protectedMethods).toStrictEqual(['put', 'delete']);
        });
    });

    describe('IdentityController get', () => {
        it('should answer 404 when it does not exist', async () => {
            const response = getResponse();
            identityService.get.mockRejectedValue(getOryError(404));

            await controller.get(getRequest({ params: { identityId: 'user' } }), response);

            expect(response.status).toHaveBeenCalledWith(404);
        });

        it('should answer the identity', async () => {
            const response = getResponse();
            identityService.get.mockResolvedValue({ id: 'user' });

            await controller.get(getRequest({ params: { identityId: 'user' } }), response);

            expect(response.status).toHaveBeenCalledWith(200);
            expect(response.send).toHaveBeenCalledWith({ id: 'user' });
        });
    });

    describe('IdentityController update', () => {
        it('should not allow an administrator to deactivate itself', async () => {
            const response = getAdminResponse();
            const body = { traits: {}, state: 'inactive' };

            await controller.update(getRequest({ params: { identityId: 'admin' }, body }), response);

            expect(response.status).toHaveBeenCalledWith(409);
            expect(identityService.update).not.toHaveBeenCalled();
        });

        it('should answer the error of Kratos', async () => {
            const response = getAdminResponse();
            identityService.update.mockRejectedValue(getOryError(400));

            await controller.update(getRequest({ params: { identityId: 'user' } }), response);

            expect(response.status).toHaveBeenCalledWith(400);
        });

        it('should allow an administrator to change its own data', async () => {
            const response = getAdminResponse();
            const body = { traits: {}, state: 'active' };
            identityService.get.mockResolvedValue(getIdentity());
            identityService.update.mockResolvedValue(getIdentity());

            await controller.update(getRequest({ params: { identityId: 'admin' }, body }), response);

            expect(identityService.update).toHaveBeenCalledWith('admin', body);
            expect(response.status).toHaveBeenCalledWith(200);
        });

        it('should deactivate other identities', async () => {
            const response = getAdminResponse();
            const body = { traits: {}, state: 'inactive' };
            identityService.get.mockResolvedValue(getIdentity());
            identityService.update.mockResolvedValue(getIdentity({ state: 'inactive' }));

            await controller.update(getRequest({ params: { identityId: 'user' }, body }), response);

            expect(identityService.update).toHaveBeenCalledWith('user', body);
            expect(response.status).toHaveBeenCalledWith(200);
        });

        it('should audit what changed, without the values', async () => {
            const response = getAdminResponse();
            identityService.get.mockResolvedValue(getIdentity());
            identityService.update.mockResolvedValue(
                getIdentity({ traits: { email: 'eve@example.com', username: 'ada' }, updatedAt: 'now' }),
            );

            await controller.update(getRequest({ params: { identityId: 'user' } }), response);

            expect(response.locals['audit']).toStrictEqual([{ state: 'active', changed: 'email' }]);
        });
    });

    describe('IdentityController delete', () => {
        it('should not allow an administrator to delete itself', async () => {
            const response = getAdminResponse();

            await controller.delete(getRequest({ params: { identityId: 'admin' } }), response);

            expect(response.status).toHaveBeenCalledWith(409);
            expect(identityService.delete).not.toHaveBeenCalled();
        });

        it('should answer 404 when it does not exist', async () => {
            const response = getAdminResponse();
            identityService.delete.mockRejectedValue(getOryError(404));

            await controller.delete(getRequest({ params: { identityId: 'user' } }), response);

            expect(response.status).toHaveBeenCalledWith(404);
        });

        it('should delete other identities', async () => {
            const response = getAdminResponse();

            await controller.delete(getRequest({ params: { identityId: 'user' } }), response);

            expect(identityService.delete).toHaveBeenCalledWith('user');
            expect(response.status).toHaveBeenCalledWith(204);
        });
    });
});
