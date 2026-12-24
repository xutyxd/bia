import { Request, Response } from 'express';
import { inject, injectable } from 'inversify';

import { OAuth2Client, OAuth2ClientInput, OAuth2ClientSecret } from '../../../../package';

import { audit, changedFields } from '../../../crosscutting/audit';
import { BaseError } from '../../../crosscutting/common/errors/base-error';

import { HTTPResponse, NoContentHTTPResponse } from '../../../crosscutting/http-server/classes/responses';
import { EHTTPMethod } from '../../../crosscutting/http-server/enums/http-method.enum';
import { IHTTPResponse, IHTTPRoute } from '../../../crosscutting/http-server/interfaces';
import { IOryErrorService, OryTokens } from '../../../crosscutting/ory';

import { ClientTokens } from '../client.tokens';
import { IOAuth2ClientController, IOAuth2ClientService } from '../interfaces';
import { OAuth2ClientValidateBody } from '../middlewares/oauth2-client-validate-body.middleware';
import { OAuth2ClientValidateParams } from '../middlewares/oauth2-client-validate-params.middleware';

@injectable()
export class OAuth2ClientController implements IOAuth2ClientController {
    public readonly path = '/:clientId';
    public middlewares = {
        before: [new OAuth2ClientValidateParams()],
    };
    public routes: IHTTPRoute[];

    constructor(
        @inject(ClientTokens.IOAuth2ClientService) private readonly oauth2ClientService: IOAuth2ClientService,
        @inject(OryTokens.IOryErrorService) private readonly oryErrorService: IOryErrorService,
    ) {
        this.routes = [
            {
                method: EHTTPMethod.GET,
                action: this.get.bind(this),
                path: '',
                permission: 'clients:view',
            },
            {
                method: EHTTPMethod.PUT,
                action: this.update.bind(this),
                path: '',
                audit: 'client.update',
                permission: 'clients:manage',
                middlewares: {
                    before: [new OAuth2ClientValidateBody()],
                },
            },
            {
                method: EHTTPMethod.DELETE,
                action: this.delete.bind(this),
                path: '',
                audit: 'client.delete',
                permission: 'clients:manage',
            },
            {
                method: EHTTPMethod.POST,
                action: this.rotateSecret.bind(this),
                path: '/secret',
                audit: 'client.rotate_secret',
                permission: 'clients:manage',
            },
            {
                method: EHTTPMethod.DELETE,
                action: this.revokeTokens.bind(this),
                path: '/tokens',
                audit: 'client.revoke_tokens',
                permission: 'clients:manage',
            },
        ];
    }

    private clientId(req: Request) {
        return (req.params as { clientId: string }).clientId;
    }

    public async get(req: Request, res: Response) {
        let response: IHTTPResponse<OAuth2Client | BaseError>;

        try {
            response = new HTTPResponse(await this.oauth2ClientService.get(this.clientId(req)), {});
        } catch (error) {
            response = await this.oryErrorService.toResponse(error);
        }

        response.reply(res);
    }

    public async update(req: Request, res: Response) {
        let response: IHTTPResponse<OAuth2Client | BaseError>;
        // The id is the one of the path, never the one of the body
        const { clientId: _clientId, ...input } = req.body as OAuth2ClientInput;

        try {
            const before = await this.oauth2ClientService.get(this.clientId(req));
            const client = await this.oauth2ClientService.update(this.clientId(req), input);

            audit(res, { changed: changedFields(before, client) });
            response = new HTTPResponse(client, {});
        } catch (error) {
            response = await this.oryErrorService.toResponse(error);
        }

        response.reply(res);
    }

    public async delete(req: Request, res: Response) {
        let response: IHTTPResponse<undefined | BaseError>;

        try {
            await this.oauth2ClientService.delete(this.clientId(req));
            response = new NoContentHTTPResponse();
        } catch (error) {
            response = await this.oryErrorService.toResponse(error);
        }

        response.reply(res);
    }

    public async rotateSecret(req: Request, res: Response) {
        let response: IHTTPResponse<OAuth2ClientSecret | BaseError>;

        try {
            response = new HTTPResponse(await this.oauth2ClientService.rotateSecret(this.clientId(req)), {});
        } catch (error) {
            response = await this.oryErrorService.toResponse(error);
        }

        response.reply(res);
    }

    public async revokeTokens(req: Request, res: Response) {
        let response: IHTTPResponse<undefined | BaseError>;

        try {
            await this.oauth2ClientService.revokeTokens(this.clientId(req));
            response = new NoContentHTTPResponse();
        } catch (error) {
            response = await this.oryErrorService.toResponse(error);
        }

        response.reply(res);
    }
}
