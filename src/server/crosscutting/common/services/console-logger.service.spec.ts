import { ConsoleLoggerService } from './console-logger.service';

describe('ConsoleLoggerService', () => {
    const consoleSpy = vi.spyOn(console, 'log').mockImplementation(() => {});
    describe('ConsoleLoggerService instance', () => {
        it('should instance', () => {
            const instance = new ConsoleLoggerService();

            expect(instance).toBeInstanceOf(ConsoleLoggerService);
        });
    });

    describe('ConsoleLoggerService info', () => {
        let loggerService: ConsoleLoggerService;

        beforeEach(() => (loggerService = new ConsoleLoggerService()));
        it('should log using info', () => {
            const consoleSpy = vi.spyOn(console, 'info').mockImplementation(() => {});

            loggerService.info('Test');

            expect(consoleSpy).toHaveBeenCalledWith('Test');

            consoleSpy.mockClear();
        });
    });

    describe('ConsoleLoggerService warn', () => {
        let loggerService: ConsoleLoggerService;

        beforeEach(() => (loggerService = new ConsoleLoggerService()));
        it('should log using warn', () => {
            const consoleSpy = vi.spyOn(console, 'warn').mockImplementation(() => {});

            loggerService.warn('Test');

            expect(consoleSpy).toHaveBeenCalledWith('Test');

            consoleSpy.mockClear();
        });
    });

    describe('ConsoleLoggerService error', () => {
        let loggerService: ConsoleLoggerService;

        beforeEach(() => (loggerService = new ConsoleLoggerService()));
        it('should log using error', () => {
            const consoleSpy = vi.spyOn(console, 'error').mockImplementation(() => {});

            loggerService.error('Test');

            expect(consoleSpy).toHaveBeenCalledWith('Test');

            consoleSpy.mockClear();
        });
    });
});
