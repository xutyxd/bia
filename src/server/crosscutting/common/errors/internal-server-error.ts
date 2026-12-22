import { EHTTPErrorCode } from '../../http-server/enums/http-error-code.enum';

import { BaseError } from './base-error';

export class InternalServerError extends BaseError {
    constructor() {
        super('An error occurred', EHTTPErrorCode.INTERNAL_SERVER_ERROR, 'An unexpected error occurred.');
    }
}
