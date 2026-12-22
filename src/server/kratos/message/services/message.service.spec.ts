import { CourierApi } from '@ory/kratos-client-fetch';

import { getKratosMessage, getRawResponse } from '@mocks/ory.mock';

import { MessageService } from './message.service';

describe('MessageService', () => {
    const courierApi = { listCourierMessagesRaw: vi.fn() };
    const service = new MessageService(courierApi as unknown as CourierApi);

    describe('MessageService list', () => {
        it('should filter by status and return the next page', async () => {
            courierApi.listCourierMessagesRaw.mockResolvedValue(getRawResponse([getKratosMessage()], 'next'));

            const page = await service.list({ status: 'sent', pageToken: 'current' });

            expect(page.data).toHaveLength(1);
            expect(page.nextPageToken).toBe('next');
            expect(courierApi.listCourierMessagesRaw).toHaveBeenCalledWith({
                pageSize: 25,
                pageToken: 'current',
                status: 'sent',
            });
        });
    });
});
