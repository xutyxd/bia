import { NextFunction, Request, Response } from 'express';
import { inject, injectable } from 'inversify';

import { pickLanguage } from '../../../../ssr/app/common/i18n/pick-language.function';
import { CommonTokens, ILoggerService } from '../../../crosscutting/common';

import { RedirectHTTPResponse } from '../../../crosscutting/http-server/classes/responses';
import { EHTTPMethod } from '../../../crosscutting/http-server/enums/http-method.enum';
import { IHTTPRoute } from '../../../crosscutting/http-server/interfaces';

import { EFlowType } from '../enums/flow-type.enum';
import { IFlowService, ISelfServiceController } from '../interfaces';
import { SelfServiceTokens } from '../self-service.tokens';

/**
 * Screens configured as `ui_url` in Kratos. Without `?flow=` the browser goes to Kratos to start one;
 * Kratos redirects back here with it, and then Angular renders the form.
 */
@injectable()
export class SelfServiceController implements ISelfServiceController {
    public readonly path = '/';
    public routes: IHTTPRoute[];

    constructor(
        @inject(CommonTokens.ILoggerService) private readonly loggerService: ILoggerService,
        @inject(SelfServiceTokens.IFlowService) private readonly flowService: IFlowService,
    ) {
        this.routes = [
            ...Object.values(EFlowType).map((type) => ({
                method: EHTTPMethod.GET,
                action: this.start.bind(this, type),
                path: `/${type}`,
            })),
            {
                method: EHTTPMethod.GET,
                action: this.logout.bind(this),
                path: '/logout',
            },
        ];
    }

    public start(type: EFlowType, req: Request, res: Response, next: NextFunction) {
        if (req.query['flow']) {
            next();
            return;
        }

        const language = pickLanguage(req.headers.cookie, req.headers['accept-language']);
        const url = this.flowService.startUrl(type, req.query, language);
        new RedirectHTTPResponse(url).reply(res);
    }

    public async logout(req: Request, res: Response) {
        let response: RedirectHTTPResponse;

        try {
            const url = await this.flowService.logoutUrl(req.headers.cookie);
            response = new RedirectHTTPResponse(url);
        } catch (error) {
            // Usually there is no session to close, so login is the right place to be
            this.loggerService.warn('Logout without a session to close', { error });
            response = new RedirectHTTPResponse('/login');
        }

        response.reply(res);
    }
}
