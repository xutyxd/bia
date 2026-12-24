import { Request, Response } from 'express';
import { inject, injectable } from 'inversify';

import { MeSessions } from '../../../package';

import { BaseError } from '../../crosscutting/common/errors/base-error';

import { HTTPResponse, NoContentHTTPResponse } from '../../crosscutting/http-server/classes/responses';
import { EHTTPMethod } from '../../crosscutting/http-server/enums/http-method.enum';
import { IHTTPResponse, IHTTPRoute } from '../../crosscutting/http-server/interfaces';
import { IOryErrorService, OryTokens } from '../../crosscutting/ory';
import { SessionValidateParams } from '../../kratos/session/middlewares/session-validate-params.middleware';

import { AuthTokens } from '../auth.tokens';
import { ICurrentSession, IMySessionsController, IMySessionService } from '../interfaces';

@injectable()
export class MySessionsController implements IMySessionsController {
    public readonly path = '/sessions';
    public routes: IHTTPRoute[];

    constructor(
        @inject(AuthTokens.IMySessionService) private readonly mySessionService: IMySessionService,
        @inject(OryTokens.IOryErrorService) private readonly oryErrorService: IOryErrorService,
    ) {
        this.routes = [
            {
                method: EHTTPMethod.GET,
                action: this.list.bind(this),
                path: '',
            },
            {
                method: EHTTPMethod.DELETE,
                action: this.revokeOthers.bind(this),
                path: '',
                audit: 'my_session.revoke_others',
            },
            {
                method: EHTTPMethod.DELETE,
                action: this.revoke.bind(this),
                path: '/:sessionId',
                audit: 'my_session.revoke',
                middlewares: {
                    before: [new SessionValidateParams()],
                },
            },
        ];
    }

    public async list(req: Request, res: Response) {
        let response: IHTTPResponse<MeSessions | BaseError>;
        const { identity: _identity, ...current } = res.locals['session'] as ICurrentSession;

        try {
            const others = await this.mySessionService.listOthers(req.headers.cookie);
            response = new HTTPResponse({ current, others }, {});
        } catch (error) {
            response = await this.oryErrorService.toResponse(error);
        }

        response.reply(res);
    }

    public async revokeOthers(req: Request, res: Response) {
        let response: IHTTPResponse<undefined | BaseError>;

        try {
            await this.mySessionService.revokeOthers(req.headers.cookie);
            response = new NoContentHTTPResponse();
        } catch (error) {
            response = await this.oryErrorService.toResponse(error);
        }

        response.reply(res);
    }

    public async revoke(req: Request, res: Response) {
        let response: IHTTPResponse<undefined | BaseError>;
        const { sessionId } = req.params as { sessionId: string };

        try {
            await this.mySessionService.revoke(sessionId, req.headers.cookie);
            response = new NoContentHTTPResponse();
        } catch (error) {
            response = await this.oryErrorService.toResponse(error);
        }

        response.reply(res);
    }
}
