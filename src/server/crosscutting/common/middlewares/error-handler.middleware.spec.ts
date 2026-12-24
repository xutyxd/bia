import { getLoggerService } from '@mocks/logger-service.mock';
import { getRequest } from '@mocks/request.mock';
import { getResponse } from '@mocks/response.mock';

import { ErrorHandler } from './error-handler.middleware';

describe('ErrorHandler', () => {
    const logger = getLoggerService();
    const handler = new ErrorHandler(logger);

    it('should have the 4 parameters Express looks for', () => {
        expect(handler.handle.bind(handler)).toHaveLength(4);
    });

    it('should answer that the request is wrong', () => {
        const response = getResponse();

        handler.handle(Object.assign(new Error('Unexpected token'), { status: 400 }), getRequest(), response, vi.fn());

        expect(response.sendStatus).toHaveBeenCalledWith(400);
        expect(logger.warn).toHaveBeenCalledOnce();
    });

    it('should log and hide any other error', () => {
        const response = getResponse();
        const error = new Error('secret');

        handler.handle(error, getRequest({ path: '/login' }), response, vi.fn());

        expect(logger.error).toHaveBeenCalledWith('Unhandled error', { method: 'GET', path: '/login', error });
        expect(response.status).toHaveBeenCalledWith(500);
        expect(JSON.stringify(vi.mocked(response.send).mock.calls)).not.toContain('secret');
    });

    it('should let Express close an answer that already started', () => {
        const next = vi.fn();
        const error = new Error('late');

        handler.handle(error, getRequest(), Object.assign(getResponse(), { headersSent: true }), next);

        expect(next).toHaveBeenCalledWith(error);
    });
});
