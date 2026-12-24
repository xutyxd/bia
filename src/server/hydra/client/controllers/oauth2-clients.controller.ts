import { Request, Response } from 'express';
import { inject, injectable } from 'inversify';

import { OAuth2ClientCreated, OAuth2ClientInput, OAuth2ClientPage } from '../../../../package';

import { audit } from '../../../crosscutting/audit';
import { BaseError } from '../../../crosscutting/common/errors/base-error';

import { CreatedHTTPResponse, HTTPResponse } from '../../../crosscutting/http-server/classes/responses';
import { EHTTPMethod } from '../../../crosscutting/http-server/enums/http-method.enum';
import { IHTTPController, IHTTPResponse, IHTTPRoute } from '../../../crosscutting/http-server/interfaces';
import { IOryErrorService, OryTokens } from '../../../crosscutting/ory';

import { ClientTokens } from '../client.tokens';
import {
    IOAuth2ClientController,
    IOAuth2ClientListRequest,
    IOAuth2ClientsController,
    IOAuth2ClientService,
} from '../interfaces';
import { OAuth2ClientValidateBody } from '../middlewares/oauth2-client-validate-body.middleware';
import { OAuth2ClientsValidateQuery } from '../middlewares/oauth2-clients-validate-query.middleware';

@injectable()
export class OAuth2ClientsController implements IOAuth2ClientsController {
    public readonly path = '/clients';
    public routes: IHTTPRoute[];
    public subControllers: IHTTPController[];

    constructor(
        @inject(ClientTokens.IOAuth2ClientService) private readonly oauth2ClientService: IOAuth2ClientService,
        @inject(ClientTokens.IOAuth2ClientController) readonly oauth2ClientController: IOAuth2ClientController,
        @inject(OryTokens.IOryErrorService) private readonly oryErrorService: IOryErrorService,
    ) {
        this.routes = [
            {
                method: EHTTPMethod.GET,
                action: this.list.bind(this),
                path: '',
                permission: 'clients:view',
                middlewares: {
                    before: [new OAuth2ClientsValidateQuery()],
                },
            },
            {
                method: EHTTPMethod.POST,
                action: this.create.bind(this),
                path: '',
                audit: 'client.create',
                permission: 'clients:manage',
                middlewares: {
                    before: [new OAuth2ClientValidateBody()],
                },
            },
        ];
        this.subControllers = [oauth2ClientController];
    }

    public async list(req: Request, res: Response) {
        let response: IHTTPResponse<OAuth2ClientPage | BaseError>;

        try {
            const page = await this.oauth2ClientService.list(req.query as IOAuth2ClientListRequest);
            response = new HTTPResponse(page, {});
        } catch (error) {
            response = await this.oryErrorService.toResponse(error);
        }

        response.reply(res);
    }

    public async create(req: Request, res: Response) {
        let response: IHTTPResponse<OAuth2ClientCreated | BaseError>;

        try {
            const created = await this.oauth2ClientService.create(req.body as OAuth2ClientInput);

            audit(res, { target_client_id: created.client.clientId });
            response = new CreatedHTTPResponse(created);
        } catch (error) {
            response = await this.oryErrorService.toResponse(error);
        }

        response.reply(res);
    }
}
