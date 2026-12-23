import { Request, Response } from 'express';
import { inject, injectable } from 'inversify';

import { ExpandTree } from '../../../../package';

import { BaseError } from '../../../crosscutting/common/errors/base-error';

import { HTTPResponse } from '../../../crosscutting/http-server/classes/responses';
import { EHTTPMethod } from '../../../crosscutting/http-server/enums/http-method.enum';
import { IHTTPResponse, IHTTPRoute } from '../../../crosscutting/http-server/interfaces';
import { IOryErrorService, OryTokens } from '../../../crosscutting/ory';

import { IExpandController, IExpandRequest, IPermissionService } from '../interfaces';
import { ExpandValidateQuery } from '../middlewares/expand-validate-query.middleware';
import { PermissionTokens } from '../permission.tokens';

@injectable()
export class ExpandController implements IExpandController {
    public readonly path = '/expand';
    public routes: IHTTPRoute[];

    constructor(
        @inject(PermissionTokens.IPermissionService) private readonly permissionService: IPermissionService,
        @inject(OryTokens.IOryErrorService) private readonly oryErrorService: IOryErrorService,
    ) {
        this.routes = [
            {
                method: EHTTPMethod.GET,
                action: this.expand.bind(this),
                path: '',
                permission: 'tuples:view',
                middlewares: {
                    before: [new ExpandValidateQuery()],
                },
            },
        ];
    }

    public async expand(req: Request, res: Response) {
        let response: IHTTPResponse<ExpandTree | BaseError>;

        try {
            response = new HTTPResponse(
                await this.permissionService.expand(req.query as unknown as IExpandRequest),
                {},
            );
        } catch (error) {
            response = await this.oryErrorService.toResponse(error);
        }

        response.reply(res);
    }
}
