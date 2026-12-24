import { getKetoError } from '@mocks/keto-ory.mock';
import { getGraphService } from '@mocks/keto-service.mock';
import { getOryErrorService } from '@mocks/ory-error-service.mock';
import { getRequest } from '@mocks/request.mock';
import { getResponse } from '@mocks/response.mock';

import { EHTTPMethod } from '../../../crosscutting/http-server/enums/http-method.enum';

import { GraphController } from './graph.controller';

const GRAPH = { tuples: [], truncated: false };

describe('GraphController', () => {
    const graphService = getGraphService();
    const controller = new GraphController(graphService, getOryErrorService());
    const [route] = controller.routes;

    describe('GraphController instance', () => {
        it('should only need to see the tuples', () => {
            expect(controller.path).toBe('/graph');
            expect(route.method).toBe(EHTTPMethod.GET);
            expect(route.permission).toBe('tuples:view');
        });

        it('should refuse half an object', () => {
            const response = getResponse();
            const next = vi.fn();

            route.middlewares?.before?.[0].handle(getRequest({ query: { namespace: 'Group' } }), response, next);

            expect(response.status).toHaveBeenCalledWith(400);
            expect(next).not.toHaveBeenCalled();
        });
    });

    describe('GraphController get', () => {
        it('should answer the error of Keto', async () => {
            const response = getResponse();
            graphService.get.mockRejectedValue(getKetoError(404));

            await controller.get(getRequest({ query: { namespace: 'Any', object: 'devs' } }), response);

            expect(response.status).toHaveBeenCalledWith(404);
        });

        it('should answer the tuples around a node', async () => {
            const response = getResponse();
            const query = { namespace: 'Group', object: 'devs' };
            graphService.get.mockResolvedValue(GRAPH);

            await controller.get(getRequest({ query }), response);

            expect(graphService.get).toHaveBeenCalledWith(query);
            expect(response.status).toHaveBeenCalledWith(200);
            expect(response.send).toHaveBeenCalledWith(GRAPH);
        });
    });
});
