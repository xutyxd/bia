import { BaseError } from '../../../common/errors/base-error';
import { EHTTPErrorCode } from '../../enums/http-error-code.enum';

import { ErrorHTTPResponse } from './error-http-response.class';

export class NotFoundHTTPResponse extends ErrorHTTPResponse {
    constructor(reason: string) {
        const error = new BaseError('Not found', EHTTPErrorCode.NOT_FOUND, reason);
        super(error);
        this.code = 404;
    }
}
