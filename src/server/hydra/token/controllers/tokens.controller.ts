import { Request, Response } from 'express';
import { inject, injectable } from 'inversify';

import { IntrospectedToken, TokenIntrospection } from '../../../../package';

import { audit } from '../../../crosscutting/audit';
import { BaseError } from '../../../crosscutting/common/errors/base-error';

import { HTTPResponse } from '../../../crosscutting/http-server/classes/responses';
import { EHTTPMethod } from '../../../crosscutting/http-server/enums/http-method.enum';
import { IHTTPResponse, IHTTPRoute } from '../../../crosscutting/http-server/interfaces';
import { IOryErrorService, OryTokens } from '../../../crosscutting/ory';

import { ITokensController, ITokenService } from '../interfaces';
import { TokenIntrospectionValidateBody } from '../middlewares/token-introspection-validate-body.middleware';
import { TokenTokens } from '../token.tokens';

/** A token is sensitive: it goes in the body, never in the url */
@injectable()
export class TokensController implements ITokensController {
    public readonly path = '/tokens';
    public routes: IHTTPRoute[];

    constructor(
        @inject(TokenTokens.ITokenService) private readonly tokenService: ITokenService,
        @inject(OryTokens.IOryErrorService) private readonly oryErrorService: IOryErrorService,
    ) {
        this.routes = [
            {
                method: EHTTPMethod.POST,
                action: this.introspect.bind(this),
                path: '/introspect',
                audit: 'token.introspect',
                permission: 'tokens:view',
                middlewares: {
                    before: [new TokenIntrospectionValidateBody()],
                },
            },
        ];
    }

    public async introspect(req: Request, res: Response) {
        let response: IHTTPResponse<IntrospectedToken | BaseError>;

        try {
            const token = await this.tokenService.introspect(req.body as TokenIntrospection);

            const { clientId, subject } = token;

            // An application acting on its own is also the subject: nobody is behind the token
            audit(res, { target_client_id: clientId, target_identity_id: subject === clientId ? undefined : subject });
            response = new HTTPResponse(token, {});
        } catch (error) {
            response = await this.oryErrorService.toResponse(error);
        }

        response.reply(res);
    }
}
