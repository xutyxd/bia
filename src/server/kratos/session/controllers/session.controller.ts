import { Request, Response } from 'express';
import { inject, injectable } from 'inversify';

import { BaseError } from '../../../crosscutting/common/errors/base-error';

import { NoContentHTTPResponse } from '../../../crosscutting/http-server/classes/responses';
import { EHTTPMethod } from '../../../crosscutting/http-server/enums/http-method.enum';
import { IHTTPResponse, IHTTPRoute } from '../../../crosscutting/http-server/interfaces';
import { IOryErrorService, OryTokens } from '../../../crosscutting/ory';

import { ISessionController, ISessionService } from '../interfaces';
import { SessionValidateParams } from '../middlewares/session-validate-params.middleware';
import { SessionTokens } from '../session.tokens';

@injectable()
export class SessionController implements ISessionController {
    public readonly path = '/:sessionId';
    public middlewares = {
        before: [new SessionValidateParams()],
    };
    public routes: IHTTPRoute[];

    constructor(
        @inject(SessionTokens.ISessionService) private readonly sessionService: ISessionService,
        @inject(OryTokens.IOryErrorService) private readonly oryErrorService: IOryErrorService,
    ) {
        this.routes = [
            {
                method: EHTTPMethod.DELETE,
                action: this.revoke.bind(this),
                path: '',
                audit: 'session.revoke',
                permission: 'sessions:manage',
            },
        ];
    }

    public async revoke(req: Request, res: Response) {
        let response: IHTTPResponse<undefined | BaseError>;
        const { sessionId } = req.params as { sessionId: string };

        try {
            await this.sessionService.revoke(sessionId);
            response = new NoContentHTTPResponse();
        } catch (error) {
            response = await this.oryErrorService.toResponse(error);
        }

        response.reply(res);
    }
}
