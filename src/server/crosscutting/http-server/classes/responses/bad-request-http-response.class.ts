import { ErrorObject } from 'ajv';

import { BaseError } from '../../../common/errors/base-error';
import { EHTTPErrorCode } from '../../enums/http-error-code.enum';
import { ErrorHTTPResponse } from './error-http-response.class';

export class BadRequestHTTPResponse extends ErrorHTTPResponse {
    private static formatError(error: ErrorObject) {
        const field = error.instancePath ? error.instancePath.replace(/\//g, '.').replace(/^\./, '') : 'value';

        switch (error.keyword) {
            case 'type':
                return `"${field}" must be a ${error.params['type']}`;

            case 'required':
                return `Missing required field "${(error.params as any).missingProperty}"`;

            case 'additionalProperties':
                return `Unknown field "${(error.params as any).additionalProperty}"`;

            case 'minLength':
                return `"${field}" must contain at least ${(error.params as any).limit} characters`;

            case 'maxLength':
                return `"${field}" must contain at most ${(error.params as any).limit} characters`;

            case 'pattern':
                return `"${field}" must match pattern ${(error.params as any).pattern}`;

            default:
                return `"${field}" ${error.message}`;
        }
    }

    constructor(
        data: ErrorObject<string, Record<string, any>, unknown>[] = [],
        reason = 'Required fields are missing/malformed from request.',
    ) {
        const messages = data.map((error) => BadRequestHTTPResponse.formatError(error)).join(', ');
        const msg = 'Param missing or malformed';
        const error = new BaseError(messages || msg, EHTTPErrorCode.BAD_REQUEST, reason);

        super(error);

        this.code = 400;
    }
}
