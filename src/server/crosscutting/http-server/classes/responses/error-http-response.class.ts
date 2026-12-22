import { BaseError } from '../../../common/errors/base-error';
import { HTTPResponse } from './http-response.class';

export class ErrorHTTPResponse extends HTTPResponse<BaseError> {
    constructor(error: BaseError) {
        super(error, {});
        this.code = 500;
        this.headers.push({ key: 'Content-Type', value: 'application/json' });
    }
}
