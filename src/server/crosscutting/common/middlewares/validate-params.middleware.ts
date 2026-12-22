import Ajv from 'ajv';
import { NextFunction, Request, Response } from 'express';

import { BadRequestHTTPResponse } from '../../http-server/classes/responses/bad-request-http-response.class';
import { IHTTPMiddleware } from '../../http-server/interfaces/http-middleware.interface';

export class ValidateParams implements IHTTPMiddleware {
    private ajv = new Ajv({ allErrors: true });

    constructor(private schema: object) {}

    handle(request: Request, response: Response, next: NextFunction) {
        const { params } = request;
        const validate = this.ajv.compile(this.schema);

        if (!validate(params)) {
            const { errors } = validate;
            // Force ! because if not valid, errors is guarante to be defined
            new BadRequestHTTPResponse(errors!).reply(response);
            return;
        }

        next();
    }
}
