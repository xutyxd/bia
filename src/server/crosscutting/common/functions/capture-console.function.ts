import { format } from 'node:util';

import { ILoggerService } from '../interfaces/logger.service.interface';

/**
 * Angular and the dependencies write to the console, with stacks of many lines: through the logger they are one line
 * of the same format as the rest
 */
export function captureConsole(logger: ILoggerService, target: Pick<Console, 'log' | 'info' | 'warn' | 'error'> = console) {
    const write =
        (level: 'info' | 'warn' | 'error') =>
        (...data: unknown[]) => {
            const error = data.find((item) => item instanceof Error);
            const message = format(...data.filter((item) => item !== error));

            logger[level](message || error?.message || '', error && { error });
        };

    target.log = target.info = write('info');
    target.warn = write('warn');
    target.error = write('error');
}
