import { getKetoError, KETO_SUBJECT_ID } from '@mocks/keto-ory.mock';
import { getRelationTupleService } from '@mocks/keto-service.mock';
import { getOryErrorService } from '@mocks/ory-error-service.mock';
import { getRequest } from '@mocks/request.mock';
import { getResponse } from '@mocks/response.mock';

import { EHTTPMethod } from '../../../crosscutting/http-server/enums/http-method.enum';

import { RelationTuplesController } from './relation-tuples.controller';

const TUPLE = { namespace: 'Role', object: 'admin', relation: 'members_user', subjectId: KETO_SUBJECT_ID };

describe('RelationTuplesController', () => {
    const relationTupleService = getRelationTupleService();
    const controller = new RelationTuplesController(relationTupleService, getOryErrorService());

    describe('RelationTuplesController instance', () => {
        it('should validate list, create and patch', () => {
            const routes = controller.routes.map(({ method, middlewares }) => [method, middlewares?.before?.length]);

            expect(controller.path).toBe('/relation-tuples');
            expect(routes).toStrictEqual([
                [EHTTPMethod.GET, 1],
                [EHTTPMethod.POST, 1],
                [EHTTPMethod.PATCH, 1],
            ]);
        });
    });

    describe('RelationTuplesController list', () => {
        it('should answer the error of Keto', async () => {
            const response = getResponse();
            relationTupleService.list.mockRejectedValue(getKetoError(400, { reason: 'unknown namespace' }));

            await controller.list(getRequest(), response);

            expect(response.status).toHaveBeenCalledWith(400);
        });

        it('should answer 500 when it is not an error of Keto', async () => {
            const response = getResponse();
            relationTupleService.list.mockRejectedValue(new Error('down'));

            await controller.list(getRequest(), response);

            expect(response.status).toHaveBeenCalledWith(500);
        });

        it('should answer a page', async () => {
            const response = getResponse();
            const page = { data: [TUPLE], nextPageToken: 'next' };
            relationTupleService.list.mockResolvedValue(page);

            await controller.list(getRequest({ query: { namespace: 'Role', pageToken: 'current' } }), response);

            expect(relationTupleService.list).toHaveBeenCalledWith({ namespace: 'Role', pageToken: 'current' });
            expect(response.status).toHaveBeenCalledWith(200);
            expect(response.send).toHaveBeenCalledWith(page);
        });
    });

    describe('RelationTuplesController create', () => {
        it('should answer the error of Keto', async () => {
            const response = getResponse();
            relationTupleService.create.mockRejectedValue(getKetoError(400));

            await controller.create(getRequest({ body: TUPLE }), response);

            expect(response.status).toHaveBeenCalledWith(400);
        });

        it('should answer the new tuple', async () => {
            const response = getResponse();
            relationTupleService.create.mockResolvedValue(TUPLE);

            await controller.create(getRequest({ body: TUPLE }), response);

            expect(relationTupleService.create).toHaveBeenCalledWith(TUPLE);
            expect(response.status).toHaveBeenCalledWith(201);
            expect(response.send).toHaveBeenCalledWith(TUPLE);
        });
    });

    describe('RelationTuplesController patch', () => {
        it('should answer 404 when a tuple to delete does not exist', async () => {
            const response = getResponse();
            relationTupleService.patch.mockRejectedValue(getKetoError(404));

            await controller.patch(getRequest({ body: [{ action: 'delete', tuple: TUPLE }] }), response);

            expect(response.status).toHaveBeenCalledWith(404);
        });

        it('should answer no content', async () => {
            const response = getResponse();
            const body = [
                { action: 'insert', tuple: TUPLE },
                { action: 'delete', tuple: { ...TUPLE, object: 'viewer' } },
            ];
            relationTupleService.patch.mockResolvedValue(undefined);

            await controller.patch(getRequest({ body }), response);

            expect(relationTupleService.patch).toHaveBeenCalledWith(body);
            expect(response.status).toHaveBeenCalledWith(204);
            expect(response.send).toHaveBeenCalledWith(undefined);
        });
    });
});
