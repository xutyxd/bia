import { Request, Response } from 'express';
import { inject, injectable } from 'inversify';

import { Me } from '../../../package';

import { CommonTokens } from '../../crosscutting/common';
import { BaseError } from '../../crosscutting/common/errors/base-error';

import { HTTPResponse } from '../../crosscutting/http-server/classes/responses';
import { EHTTPMethod } from '../../crosscutting/http-server/enums/http-method.enum';
import { IHTTPController, IHTTPMiddleware, IHTTPResponse, IHTTPRoute } from '../../crosscutting/http-server/interfaces';
import { IOryErrorService, OryTokens } from '../../crosscutting/ory';

import { AuthTokens } from '../auth.tokens';
import { IAuthService, ICurrentSession, IMeController, IMySessionsController } from '../interfaces';

@injectable()
export class MeController implements IMeController {
    public readonly path = '/api/me';
    public middlewares: { before: IHTTPMiddleware[] };
    public routes: IHTTPRoute[];
    public subControllers: IHTTPController[];

    constructor(
        @inject(AuthTokens.IAuthService) private readonly authService: IAuthService,
        @inject(CommonTokens.IValidateOrigin) readonly validateOrigin: IHTTPMiddleware,
        @inject(AuthTokens.IValidateSession) readonly validateSession: IHTTPMiddleware,
        @inject(AuthTokens.IMySessionsController) readonly mySessionsController: IMySessionsController,
        @inject(OryTokens.IOryErrorService) private readonly oryErrorService: IOryErrorService,
    ) {
        this.middlewares = { before: [validateOrigin, validateSession] };
        this.routes = [
            {
                method: EHTTPMethod.GET,
                action: this.get.bind(this),
                path: '',
            },
        ];
        this.subControllers = [mySessionsController];
    }

    public async get(_req: Request, res: Response) {
        let response: IHTTPResponse<Me | BaseError>;
        const { identity } = res.locals['session'] as ICurrentSession;
        const { id, traits, addresses, createdAt } = identity;

        try {
            const { admin, permissions } = await this.authService.permissions(id);
            response = new HTTPResponse({ id, traits, addresses, createdAt, admin, permissions }, {});
        } catch (error) {
            response = await this.oryErrorService.toResponse(error);
        }

        response.reply(res);
    }
}
