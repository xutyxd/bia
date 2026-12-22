import { getKetoError, KETO_SUBJECT_ID } from '@mocks/keto-ory.mock';
import { getPermissionService } from '@mocks/keto-service.mock';
import { getOryErrorService } from '@mocks/ory-error-service.mock';
import { getRequest } from '@mocks/request.mock';
import { getResponse } from '@mocks/response.mock';

import { EHTTPMethod } from '../../../crosscutting/http-server/enums/http-method.enum';

import { ExpandController } from './expand.controller';

const QUERY = { namespace: 'Role', object: 'admin', relation: 'members_user', maxDepth: '3' };

describe('ExpandController', () => {
    const permissionService = getPermissionService();
    const controller = new ExpandController(permissionService, getOryErrorService());

    describe('ExpandController instance', () => {
        it('should validate the query of the expand', () => {
            const [route] = controller.routes;

            expect(controller.path).toBe('/expand');
            expect(route.method).toBe(EHTTPMethod.GET);
            expect(route.middlewares?.before).toHaveLength(1);
        });
    });

    describe('ExpandController expand', () => {
        it('should answer 404 when Keto does not know the object', async () => {
            const response = getResponse();
            permissionService.expand.mockRejectedValue(getKetoError(404));

            await controller.expand(getRequest({ query: QUERY }), response);

            expect(response.status).toHaveBeenCalledWith(404);
        });

        it('should answer the tree', async () => {
            const response = getResponse();
            const tree = { type: 'union', children: [{ type: 'leaf', subjectId: KETO_SUBJECT_ID }] };
            permissionService.expand.mockResolvedValue(tree);

            await controller.expand(getRequest({ query: QUERY }), response);

            expect(permissionService.expand).toHaveBeenCalledWith(QUERY);
            expect(response.status).toHaveBeenCalledWith(200);
            expect(response.send).toHaveBeenCalledWith(tree);
        });
    });
});
