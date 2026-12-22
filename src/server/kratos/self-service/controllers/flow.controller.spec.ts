import { getFlowService } from '@mocks/flow-service.mock';
import { getOryErrorService } from '@mocks/ory-error-service.mock';
import { FLOW_ID, getOryError } from '@mocks/ory.mock';
import { getRequest } from '@mocks/request.mock';
import { getResponse } from '@mocks/response.mock';

import { FlowController } from './flow.controller';

describe('FlowController', () => {
    const flowService = getFlowService();
    const controller = new FlowController(flowService, getOryErrorService());
    const request = getRequest({ params: { type: 'login', flowId: FLOW_ID }, headers: { cookie: 'cookie' } });

    describe('FlowController get', () => {
        it('should answer 404 when the flow expired', async () => {
            const response = getResponse();
            flowService.get.mockRejectedValue(getOryError(410));

            await controller.get(request, response);

            expect(response.status).toHaveBeenCalledWith(404);
        });

        it('should answer the flow', async () => {
            const response = getResponse();
            flowService.get.mockResolvedValue({ id: FLOW_ID });

            await controller.get(request, response);

            expect(flowService.get).toHaveBeenCalledWith('login', FLOW_ID, 'cookie');
            expect(response.send).toHaveBeenCalledWith({ id: FLOW_ID });
        });
    });
});
