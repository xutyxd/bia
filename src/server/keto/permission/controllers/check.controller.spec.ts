import { getKetoError, KETO_SUBJECT_ID } from '@mocks/keto-ory.mock';
import { getPermissionService } from '@mocks/keto-service.mock';
import { getOryErrorService } from '@mocks/ory-error-service.mock';
import { getRequest } from '@mocks/request.mock';
import { getResponse } from '@mocks/response.mock';

import { EHTTPMethod } from '../../../crosscutting/http-server/enums/http-method.enum';

import { CheckController } from './check.controller';

const CHECK = { namespace: 'Application', object: 'bia', relation: 'configure', subjectId: KETO_SUBJECT_ID };

describe('CheckController', () => {
    const permissionService = getPermissionService();
    const controller = new CheckController(permissionService, getOryErrorService());

    describe('CheckController instance', () => {
        it('should validate the body of the check', () => {
            const [route] = controller.routes;

            expect(controller.path).toBe('/check');
            expect(route.method).toBe(EHTTPMethod.POST);
            expect(route.middlewares?.before).toHaveLength(1);
        });
    });

    describe('CheckController check', () => {
        it('should answer the error of Keto', async () => {
            const response = getResponse();
            permissionService.check.mockRejectedValue(getKetoError(400, { reason: 'unknown relation' }));

            await controller.check(getRequest({ body: CHECK }), response);

            expect(response.status).toHaveBeenCalledWith(400);
        });

        it('should answer a denial with 200', async () => {
            const response = getResponse();
            permissionService.check.mockResolvedValue({ allowed: false, took: 1.2 });

            await controller.check(getRequest({ body: CHECK }), response);

            expect(response.status).toHaveBeenCalledWith(200);
            expect(response.send).toHaveBeenCalledWith({ allowed: false, took: 1.2 });
        });

        it('should answer what Keto decides', async () => {
            const response = getResponse();
            const body = { ...CHECK, maxDepth: 3 };
            permissionService.check.mockResolvedValue({ allowed: true, took: 4.5 });

            await controller.check(getRequest({ body }), response);

            expect(permissionService.check).toHaveBeenCalledWith(body);
            expect(response.status).toHaveBeenCalledWith(200);
            expect(response.send).toHaveBeenCalledWith({ allowed: true, took: 4.5 });
        });
    });

    describe('CheckController checkBatch', () => {
        it('should answer the error of Keto', async () => {
            const response = getResponse();
            permissionService.checkBatch.mockRejectedValue(getKetoError(400));

            await controller.checkBatch(getRequest({ body: [CHECK] }), response);

            expect(response.status).toHaveBeenCalledWith(400);
        });

        it('should answer every check', async () => {
            const response = getResponse();
            permissionService.checkBatch.mockResolvedValue([{ allowed: true }]);

            await controller.checkBatch(getRequest({ body: [CHECK] }), response);

            expect(permissionService.checkBatch).toHaveBeenCalledWith([CHECK]);
            expect(response.status).toHaveBeenCalledWith(200);
            expect(response.send).toHaveBeenCalledWith([{ allowed: true }]);
        });
    });
});
