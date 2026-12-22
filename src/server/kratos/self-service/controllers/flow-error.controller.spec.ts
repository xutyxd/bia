import { getFlowService } from '@mocks/flow-service.mock';
import { getOryErrorService } from '@mocks/ory-error-service.mock';
import { getOryError } from '@mocks/ory.mock';
import { getRequest } from '@mocks/request.mock';
import { getResponse } from '@mocks/response.mock';

import { FlowErrorController } from './flow-error.controller';

describe('FlowErrorController', () => {
    const flowService = getFlowService();
    const controller = new FlowErrorController(flowService, getOryErrorService());
    const request = getRequest({ params: { errorId: 'error' } });

    describe('FlowErrorController get', () => {
        it('should answer 404 when it does not exist', async () => {
            const response = getResponse();
            flowService.error.mockRejectedValue(getOryError(404));

            await controller.get(request, response);

            expect(response.status).toHaveBeenCalledWith(404);
        });

        it('should answer the error', async () => {
            const response = getResponse();
            flowService.error.mockResolvedValue({ id: 'error', message: 'Forbidden' });

            await controller.get(request, response);

            expect(flowService.error).toHaveBeenCalledWith('error');
            expect(response.send).toHaveBeenCalledWith({ id: 'error', message: 'Forbidden' });
        });
    });
});
