import { ResponseError } from '@ory/kratos-client-fetch';

import { getLoggerService } from '@mocks/logger-service.mock';
import { getOryError } from '@mocks/ory.mock';

import { OryErrorService } from './ory-error.service';

describe('OryErrorService', () => {
    describe('OryErrorService toResponse', () => {
        it('should log and hide unknown errors', async () => {
            const loggerService = getLoggerService();
            const error = new Error('connect ECONNREFUSED 10.0.0.1');

            const response = await new OryErrorService(loggerService).toResponse(error);

            expect(response.code).toBe(500);
            expect(JSON.stringify(response.data)).not.toContain('10.0.0.1');
            expect(loggerService.error).toHaveBeenCalledWith('Request to Ory failed', { error });
        });

        it('should log and hide server errors of Ory', async () => {
            const loggerService = getLoggerService();

            const response = await new OryErrorService(loggerService).toResponse(getOryError(502));

            expect(response.code).toBe(500);
            expect(loggerService.error).toHaveBeenCalledOnce();
        });

        it.each([
            [400, 400],
            [401, 401],
            [403, 403],
            [404, 404],
            [409, 409],
            [410, 404],
        ])('should translate %i to %i', async (status, expected) => {
            const response = await new OryErrorService(getLoggerService()).toResponse(getOryError(status));

            expect(response.code).toBe(expected);
        });

        it('should keep the reason of Ory', async () => {
            const error = getOryError(409, { reason: 'Already exists' });

            const response = await new OryErrorService(getLoggerService()).toResponse(error);

            expect(response.data.reason).toBe('Already exists');
        });

        it('should use the status when the body is not json', async () => {
            const error = new ResponseError(new Response('<html>', { status: 404, statusText: 'Not Found' }));

            const response = await new OryErrorService(getLoggerService()).toResponse(error);

            expect(response.data.reason).toBe('Not Found');
        });
    });
});
