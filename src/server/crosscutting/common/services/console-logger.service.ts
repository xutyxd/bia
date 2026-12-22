import { injectable } from 'inversify';

import { ILoggerService } from '../interfaces/logger.service.interface';

@injectable()
export class ConsoleLoggerService implements ILoggerService {
    public info(...data: any[]) {
        console.info(...data);
    }

    public warn(...data: any[]) {
        console.warn(...data);
    }

    public error(...data: any[]) {
        console.error(...data);
    }
}
