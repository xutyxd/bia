import { getRequest } from '@mocks/request.mock';
import { getResponse } from '@mocks/response.mock';

import { requestContext } from '../functions/request-context.function';

import { RequestId } from './request-id.middleware';

describe('RequestId', () => {
    const handle = (headers = {}) => {
        const response = getResponse();
        let requestId: string | undefined;

        new RequestId().handle(getRequest({ headers }), response, () => {
            requestId = requestContext.getStore()?.requestId;
        });
        expect(response.header).toHaveBeenCalledWith('X-Request-Id', requestId);

        return requestId;
    };

    it('should keep the one of the proxy', () => {
        expect(handle({ 'x-request-id': 'abc-1' })).toBe('abc-1');
    });

    it.each([undefined, 'with spaces', 'a'.repeat(129)])('should create one instead of %s', (received) => {
        expect(handle({ 'x-request-id': received })).toMatch(/^[\da-f-]{36}$/);
    });
});
