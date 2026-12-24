import { Request, Response } from 'express';
import { inject, injectable } from 'inversify';

import { KetoNamespace } from '../../../../package';

import { BaseError } from '../../../crosscutting/common/errors/base-error';

import { ErrorHTTPResponse, HTTPResponse } from '../../../crosscutting/http-server/classes/responses';
import { EHTTPMethod } from '../../../crosscutting/http-server/enums/http-method.enum';
import { IHTTPResponse, IHTTPRoute } from '../../../crosscutting/http-server/interfaces';
import { CommonTokens, ILoggerService } from '../../../crosscutting/common';
import { InternalServerError } from '../../../crosscutting/common/errors/internal-server-error';

import { INamespacesController, INamespaceService } from '../interfaces';
import { NamespaceTokens } from '../namespace.tokens';

@injectable()
export class NamespacesController implements INamespacesController {
    public readonly path = '/namespaces';
    public routes: IHTTPRoute[];

    constructor(
        @inject(NamespaceTokens.INamespaceService) private readonly namespaceService: INamespaceService,
        @inject(CommonTokens.ILoggerService) private readonly loggerService: ILoggerService,
    ) {
        this.routes = [
            {
                method: EHTTPMethod.GET,
                action: this.list.bind(this),
                path: '',
                permission: 'tuples:view',
            },
        ];
    }

    public async list(_req: Request, res: Response) {
        let response: IHTTPResponse<KetoNamespace[] | BaseError>;

        try {
            response = new HTTPResponse(await this.namespaceService.list(), {});
        } catch (error) {
            // The file is ours, not Ory's: KETO_NAMESPACES_FILE is wrong
            this.loggerService.error('KETO_NAMESPACES_FILE can not be read', { error });
            response = new ErrorHTTPResponse(new InternalServerError());
        }

        response.reply(res);
    }
}
