import { getLoggerService } from '@mocks/logger-service.mock';

import { captureConsole } from './capture-console.function';

describe('captureConsole', () => {
    it('should send the console to the logger', () => {
        const logger = getLoggerService();
        const target = { log: vi.fn(), info: vi.fn(), warn: vi.fn(), error: vi.fn() };
        const error = new Error('Broken');

        captureConsole(logger, target);
        target.log('port %d', 4000);
        target.warn('careful');
        target.error('ERROR', error);
        target.error(error);

        expect(logger.info).toHaveBeenCalledWith('port 4000', undefined);
        expect(logger.warn).toHaveBeenCalledWith('careful', undefined);
        expect(logger.error).toHaveBeenNthCalledWith(1, 'ERROR', { error });
        expect(logger.error).toHaveBeenNthCalledWith(2, 'Broken', { error });
    });
});
