import { Request, Response } from 'express';
import { inject, injectable } from 'inversify';

import { SessionPage } from '../../../../package';

import { BaseError } from '../../../crosscutting/common/errors/base-error';

import { HTTPResponse } from '../../../crosscutting/http-server/classes/responses';
import { EHTTPMethod } from '../../../crosscutting/http-server/enums/http-method.enum';
import { IHTTPController, IHTTPResponse, IHTTPRoute } from '../../../crosscutting/http-server/interfaces';
import { IOryErrorService, OryTokens } from '../../../crosscutting/ory';

import { ISessionController, ISessionListRequest, ISessionsController, ISessionService } from '../interfaces';
import { SessionsValidateQuery } from '../middlewares/sessions-validate-query.middleware';
import { SessionTokens } from '../session.tokens';

@injectable()
export class SessionsController implements ISessionsController {
    public readonly path = '/sessions';
    public routes: IHTTPRoute[];
    public subControllers: IHTTPController[];

    constructor(
        @inject(SessionTokens.ISessionService) private readonly sessionService: ISessionService,
        @inject(SessionTokens.ISessionController) readonly sessionController: ISessionController,
        @inject(OryTokens.IOryErrorService) private readonly oryErrorService: IOryErrorService,
    ) {
        this.routes = [
            {
                method: EHTTPMethod.GET,
                action: this.list.bind(this),
                path: '',
                audit: 'session.list',
                permission: 'sessions:view',
                middlewares: {
                    before: [new SessionsValidateQuery()],
                },
            },
        ];
        this.subControllers = [sessionController];
    }

    public async list(req: Request, res: Response) {
        let response: IHTTPResponse<SessionPage | BaseError>;

        try {
            const page = await this.sessionService.list(req.query as ISessionListRequest);
            response = new HTTPResponse(page, {});
        } catch (error) {
            response = await this.oryErrorService.toResponse(error);
        }

        response.reply(res);
    }
}
