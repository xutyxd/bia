import { BaseError } from '../../../../crosscutting/common/errors/base-error';
import { EHTTPErrorCode } from '../../enums/http-error-code.enum';

import { ErrorHTTPResponse } from './error-http-response.class';

export class ConflictHTTPResponse extends ErrorHTTPResponse {
    constructor(reason: string) {
        const error = new BaseError('Conflict ocurred', EHTTPErrorCode.CONFLICT, reason);
        super(error);
        this.code = 409;
    }
}
