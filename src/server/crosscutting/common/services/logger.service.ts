import { inject, injectable } from 'inversify';

import { CommonTokens } from '../common.tokens';
import { requestContext } from '../functions/request-context.function';
import { toErrorFields } from '../functions/to-error-fields.function';
import { IEnvironmentService } from '../interfaces/environment.service.interface';
import { ILoggerService, LogFields } from '../interfaces/logger.service.interface';

const LEVELS = ['info', 'warn', 'error'] as const;

type Level = (typeof LEVELS)[number];

/**
 * JSON lines in stdout, the format every collector understands (Promtail, Alloy, vlagent, Fluent Bit...).
 * Fields are flat, so they are searched by the same name in all of them.
 */
@injectable()
export class LoggerService implements ILoggerService {
    constructor(
        @inject(CommonTokens.IEnvironmentService)
        private readonly environment: Pick<IEnvironmentService, 'appVersion' | 'logFormat' | 'logLevel'>,
    ) {}

    public info(message: string, fields?: LogFields) {
        this.log('info', message, fields);
    }

    public warn(message: string, fields?: LogFields) {
        this.log('warn', message, fields);
    }

    public error(message: string, fields?: LogFields) {
        this.log('error', message, fields);
    }

    public audit(message: string, fields: LogFields) {
        this.write('info', 'audit', message, fields);
    }

    private log(level: Level, message: string, fields?: LogFields) {
        // A level that does not exist hides nothing
        if (LEVELS.indexOf(level) >= LEVELS.indexOf(this.environment.logLevel as Level)) {
            this.write(level, 'app', message, fields);
        }
    }

    private write(level: Level, type: 'app' | 'audit', message: string, { error, ...fields }: LogFields = {}) {
        const time = new Date().toISOString();
        const data = {
            request_id: requestContext.getStore()?.requestId,
            ...fields,
            ...(error !== undefined && toErrorFields(error)),
        };

        process.stdout.write(
            this.environment.logFormat === 'text'
                ? this.toText(time, level, message, data)
                : `${JSON.stringify({
                      ...data,
                      // Last, so no field can pretend to be them
                      time,
                      level,
                      msg: message,
                      log_type: type,
                      service: 'bia',
                      version: this.environment.appVersion,
                  })}\n`,
        );
    }

    /** For the terminal of who develops */
    private toText(time: string, level: Level, message: string, { error_stack, ...data }: Record<string, unknown>) {
        const fields = Object.entries(data)
            .filter(([, value]) => value !== undefined)
            .map(([key, value]) => ` ${key}=${JSON.stringify(value)}`);

        return `${time} ${level.toUpperCase()} ${message}${fields.join('')}\n${error_stack ? `${error_stack}\n` : ''}`;
    }
}
