import { getOryErrorService } from '@mocks/ory-error-service.mock';
import { getRequest } from '@mocks/request.mock';
import { getResponse } from '@mocks/response.mock';

import { MessagesController } from './messages.controller';

describe('MessagesController', () => {
    const messageService = { list: vi.fn() };
    const controller = new MessagesController(messageService, getOryErrorService());

    describe('MessagesController list', () => {
        it('should answer 500 when Kratos is down', async () => {
            const response = getResponse();
            messageService.list.mockRejectedValue(new Error('Kratos is down'));

            await controller.list(getRequest(), response);

            expect(response.status).toHaveBeenCalledWith(500);
        });

        it('should answer a page', async () => {
            const response = getResponse();
            messageService.list.mockResolvedValue({ data: [] });

            await controller.list(getRequest({ query: { status: 'sent' } }), response);

            expect(messageService.list).toHaveBeenCalledWith({ status: 'sent' });
            expect(response.send).toHaveBeenCalledWith({ data: [] });
        });
    });
});
