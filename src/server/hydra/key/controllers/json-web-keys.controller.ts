import { Request, Response } from 'express';
import { inject, injectable } from 'inversify';

import { JsonWebKey, JsonWebKeyCreate, JsonWebKeySet } from '../../../../package';

import { audit } from '../../../crosscutting/audit';
import { BaseError } from '../../../crosscutting/common/errors/base-error';

import {
    CreatedHTTPResponse,
    HTTPResponse,
    NoContentHTTPResponse,
} from '../../../crosscutting/http-server/classes/responses';
import { EHTTPMethod } from '../../../crosscutting/http-server/enums/http-method.enum';
import { IHTTPResponse, IHTTPRoute } from '../../../crosscutting/http-server/interfaces';
import { IOryErrorService, OryTokens } from '../../../crosscutting/ory';

import { IJsonWebKeysController, IJsonWebKeyService } from '../interfaces';
import { KeyTokens } from '../key.tokens';
import { JsonWebKeyCreateValidateBody } from '../middlewares/json-web-key-create-validate-body.middleware';
import { JsonWebKeySetValidateParams } from '../middlewares/json-web-key-set-validate-params.middleware';
import { JsonWebKeyValidateParams } from '../middlewares/json-web-key-validate-params.middleware';

@injectable()
export class JsonWebKeysController implements IJsonWebKeysController {
    public readonly path = '/keys';
    public routes: IHTTPRoute[];

    constructor(
        @inject(KeyTokens.IJsonWebKeyService) private readonly jsonWebKeyService: IJsonWebKeyService,
        @inject(OryTokens.IOryErrorService) private readonly oryErrorService: IOryErrorService,
    ) {
        this.routes = [
            {
                method: EHTTPMethod.GET,
                action: this.list.bind(this),
                path: '',
                permission: 'keys:view',
            },
            {
                method: EHTTPMethod.POST,
                action: this.create.bind(this),
                path: '/:set',
                audit: 'key.create',
                permission: 'keys:manage',
                middlewares: {
                    before: [new JsonWebKeySetValidateParams(), new JsonWebKeyCreateValidateBody()],
                },
            },
            {
                method: EHTTPMethod.DELETE,
                action: this.delete.bind(this),
                path: '/:set/:kid',
                audit: 'key.delete',
                permission: 'keys:manage',
                middlewares: {
                    before: [new JsonWebKeyValidateParams()],
                },
            },
        ];
    }

    public async list(_req: Request, res: Response) {
        let response: IHTTPResponse<JsonWebKeySet[] | BaseError>;

        try {
            response = new HTTPResponse(await this.jsonWebKeyService.listSets(), {});
        } catch (error) {
            response = await this.oryErrorService.toResponse(error);
        }

        response.reply(res);
    }

    public async create(req: Request, res: Response) {
        let response: IHTTPResponse<JsonWebKey | BaseError>;
        const { set } = req.params as { set: string };

        try {
            const key = await this.jsonWebKeyService.create(set, req.body as JsonWebKeyCreate);

            audit(res, { target_key_id: key.kid });
            response = new CreatedHTTPResponse(key);
        } catch (error) {
            response = await this.oryErrorService.toResponse(error);
        }

        response.reply(res);
    }

    public async delete(req: Request, res: Response) {
        let response: IHTTPResponse<undefined | BaseError>;
        const { set, kid } = req.params as { set: string; kid: string };

        try {
            await this.jsonWebKeyService.delete(set, kid);
            response = new NoContentHTTPResponse();
        } catch (error) {
            response = await this.oryErrorService.toResponse(error);
        }

        response.reply(res);
    }
}
