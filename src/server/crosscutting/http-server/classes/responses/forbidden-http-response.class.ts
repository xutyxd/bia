import { BaseError } from '../../../common/errors/base-error';
import { EHTTPErrorCode } from '../../enums/http-error-code.enum';

import { ErrorHTTPResponse } from './error-http-response.class';

export class ForbiddenHTTPResponse extends ErrorHTTPResponse {
    constructor(reason: string) {
        const error = new BaseError('Forbidden', EHTTPErrorCode.FORBIDDEN, reason);
        super(error);
        this.code = 403;
    }
}
