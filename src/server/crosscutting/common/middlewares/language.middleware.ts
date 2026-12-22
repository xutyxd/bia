import { NextFunction, Request, Response } from 'express';
import { inject, injectable } from 'inversify';

import { IHTTPMiddleware } from '../../http-server/interfaces/http-middleware.interface';

import { CommonTokens } from '../common.tokens';
import { IEnvironmentService } from '../interfaces/environment.service.interface';

import { LANGUAGE_COOKIE, LANGUAGE_PARAM } from '../../../../ssr/app/common/i18n/language.const';
import { isLanguage } from '../../../../ssr/app/common/i18n/pick-language.function';

const ONE_YEAR = 365 * 24 * 60 * 60 * 1000;

/**
 * `?lang=en` on any screen: keeps the language in a cookie and sends back to the same address without it.
 * The selector of the screens is a link, so it also works without JavaScript (forms of Kratos).
 */
@injectable()
export class Language implements IHTTPMiddleware {
    /** Behind the proxy the request arrives in plain http: the public address says whether the cookie is secure */
    private readonly secure: boolean;

    constructor(
        @inject(CommonTokens.IEnvironmentService)
        environment: Pick<IEnvironmentService, 'publicUrl'>,
    ) {
        this.secure = new URL(environment.publicUrl).protocol === 'https:';
    }

    handle(request: Request, response: Response, next: NextFunction) {
        const language = request.query[LANGUAGE_PARAM];

        if (request.method !== 'GET' || request.path.startsWith('/api/') || language === undefined) {
            next();

            return;
        }

        if (isLanguage(language)) {
            response.cookie(LANGUAGE_COOKIE, language, {
                maxAge: ONE_YEAR,
                path: '/',
                sameSite: 'lax',
                secure: this.secure,
            });
        }

        const url = new URL(request.originalUrl, 'http://localhost');
        url.searchParams.delete(LANGUAGE_PARAM);
        response.redirect(303, `${url.pathname}${url.search}`);
    }
}
