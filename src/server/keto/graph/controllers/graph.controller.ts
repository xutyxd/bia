import { Request, Response } from 'express';
import { inject, injectable } from 'inversify';

import { RelationGraph, RelationGraphQuery } from '../../../../package';

import { BaseError } from '../../../crosscutting/common/errors/base-error';

import { HTTPResponse } from '../../../crosscutting/http-server/classes/responses';
import { EHTTPMethod } from '../../../crosscutting/http-server/enums/http-method.enum';
import { IHTTPResponse, IHTTPRoute } from '../../../crosscutting/http-server/interfaces';
import { IOryErrorService, OryTokens } from '../../../crosscutting/ory';

import { GraphTokens } from '../graph.tokens';
import { IGraphController, IGraphService } from '../interfaces';
import { GraphValidateQuery } from '../middlewares/graph-validate-query.middleware';

@injectable()
export class GraphController implements IGraphController {
    public readonly path = '/graph';
    public routes: IHTTPRoute[];

    constructor(
        @inject(GraphTokens.IGraphService) private readonly graphService: IGraphService,
        @inject(OryTokens.IOryErrorService) private readonly oryErrorService: IOryErrorService,
    ) {
        this.routes = [
            {
                method: EHTTPMethod.GET,
                action: this.get.bind(this),
                path: '',
                permission: 'tuples:view',
                middlewares: {
                    before: [new GraphValidateQuery()],
                },
            },
        ];
    }

    public async get(req: Request, res: Response) {
        let response: IHTTPResponse<RelationGraph | BaseError>;

        try {
            response = new HTTPResponse(await this.graphService.get(req.query as RelationGraphQuery), {});
        } catch (error) {
            response = await this.oryErrorService.toResponse(error);
        }

        response.reply(res);
    }
}
