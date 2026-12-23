import { Request, Response } from 'express';
import { inject, injectable } from 'inversify';

import { IdentitySchema } from '../../../../package';

import { BaseError } from '../../../crosscutting/common/errors/base-error';

import { HTTPResponse } from '../../../crosscutting/http-server/classes/responses';
import { EHTTPMethod } from '../../../crosscutting/http-server/enums/http-method.enum';
import { IHTTPResponse, IHTTPRoute } from '../../../crosscutting/http-server/interfaces';
import { IOryErrorService, OryTokens } from '../../../crosscutting/ory';

import { ISchemasController, ISchemaService } from '../interfaces';
import { SchemaTokens } from '../schema.tokens';

@injectable()
export class SchemasController implements ISchemasController {
    public readonly path = '/schemas';
    public routes: IHTTPRoute[];

    constructor(
        @inject(SchemaTokens.ISchemaService) private readonly schemaService: ISchemaService,
        @inject(OryTokens.IOryErrorService) private readonly oryErrorService: IOryErrorService,
    ) {
        this.routes = [
            {
                method: EHTTPMethod.GET,
                action: this.list.bind(this),
                path: '',
                permission: 'identities:view',
            },
        ];
    }

    public async list(_req: Request, res: Response) {
        let response: IHTTPResponse<IdentitySchema[] | BaseError>;

        try {
            const schemas = await this.schemaService.list();
            response = new HTTPResponse(schemas, {});
        } catch (error) {
            response = await this.oryErrorService.toResponse(error);
        }

        response.reply(res);
    }
}
