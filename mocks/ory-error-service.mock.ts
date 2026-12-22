import { IOryErrorService } from '../src/server/crosscutting/ory';
import { OryErrorService } from '../src/server/crosscutting/ory/services/ory-error.service';

import { getLoggerService } from './logger-service.mock';

/** Real service: controllers must answer what it decides */
export function getOryErrorService(): IOryErrorService {
    return new OryErrorService(getLoggerService());
}
