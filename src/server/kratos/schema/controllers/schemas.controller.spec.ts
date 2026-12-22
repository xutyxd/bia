import { getOryErrorService } from '@mocks/ory-error-service.mock';
import { getRequest } from '@mocks/request.mock';
import { getResponse } from '@mocks/response.mock';

import { SchemasController } from './schemas.controller';

describe('SchemasController', () => {
    const schemaService = { list: vi.fn() };
    const controller = new SchemasController(schemaService, getOryErrorService());

    describe('SchemasController list', () => {
        it('should answer 500 when Kratos is down', async () => {
            const response = getResponse();
            schemaService.list.mockRejectedValue(new Error('Kratos is down'));

            await controller.list(getRequest(), response);

            expect(response.status).toHaveBeenCalledWith(500);
        });

        it('should answer the schemas', async () => {
            const response = getResponse();
            schemaService.list.mockResolvedValue([{ id: 'default', schema: {} }]);

            await controller.list(getRequest(), response);

            expect(response.send).toHaveBeenCalledWith([{ id: 'default', schema: {} }]);
        });
    });
});
