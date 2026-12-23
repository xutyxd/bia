import express from 'express';
import { inject, injectable } from 'inversify';

import { AuthTokens } from '../../auth';
import { EHTTPMethod } from '../../crosscutting/http-server/enums/http-method.enum';
import { IHTTPMiddleware, IHTTPRoute } from '../../crosscutting/http-server/interfaces';

import { GuidesTokens } from '../guides.tokens';
import { IGuidesController } from '../interfaces/guides.controller.interface';

/**
 * Guides of Bia (docs/guides), only for administrators. Their folder is not in the public files of the browser:
 * this is the only way to them
 */
@injectable()
export class GuidesController implements IGuidesController {
    public readonly path = '/guides';
    public middlewares: { before: IHTTPMiddleware[] };
    public routes: IHTTPRoute[];

    constructor(
        @inject(AuthTokens.IValidateAdminPage) readonly validateAdminPage: IHTTPMiddleware,
        @inject(GuidesTokens.Folder) readonly folder: string,
    ) {
        this.middlewares = { before: [validateAdminPage] };
        this.routes = [
            {
                method: EHTTPMethod.GET,
                path: '/{*file}',
                // Not in shared caches, and the browser asks each time: the permission may have been removed
                action: express.static(folder, {
                    cacheControl: false,
                    setHeaders: (response) => response.setHeader('Cache-Control', 'private, no-cache'),
                }),
            },
        ];
    }
}
