import { getNamespaceService } from '@mocks/keto-service.mock';
import { getLoggerService } from '@mocks/logger-service.mock';
import { getRequest } from '@mocks/request.mock';
import { getResponse } from '@mocks/response.mock';

import { InternalServerError } from '../../../crosscutting/common/errors/internal-server-error';

import { NamespacesController } from './namespaces.controller';

describe('NamespacesController', () => {
    const namespaceService = getNamespaceService();
    const loggerService = getLoggerService();
    const controller = new NamespacesController(namespaceService, loggerService);

    describe('NamespacesController instance', () => {
        it('should list without validation', () => {
            expect(controller.path).toBe('/namespaces');
            expect(controller.routes).toHaveLength(1);
            expect(controller.routes[0].middlewares).toBeUndefined();
        });
    });

    describe('NamespacesController list', () => {
        it('should log and answer 500 when the file cannot be read', async () => {
            const response = getResponse();
            const error = new Error('ENOENT: no such file or directory');
            namespaceService.list.mockRejectedValue(error);

            await controller.list(getRequest(), response);

            expect(loggerService.error).toHaveBeenCalledWith('KETO_NAMESPACES_FILE can not be read', { error });
            expect(response.status).toHaveBeenCalledWith(500);
            expect(response.send).toHaveBeenCalledWith(new InternalServerError());
        });

        it('should answer no namespaces without the file', async () => {
            const response = getResponse();
            namespaceService.list.mockResolvedValue([]);

            await controller.list(getRequest(), response);

            expect(response.status).toHaveBeenCalledWith(200);
            expect(response.send).toHaveBeenCalledWith([]);
        });

        it('should answer the namespaces', async () => {
            const response = getResponse();
            const namespaces = [{ name: 'User', relations: [], permissions: [] }];
            namespaceService.list.mockResolvedValue(namespaces);

            await controller.list(getRequest(), response);

            expect(loggerService.error).not.toHaveBeenCalled();
            expect(response.status).toHaveBeenCalledWith(200);
            expect(response.send).toHaveBeenCalledWith(namespaces);
        });
    });
});
