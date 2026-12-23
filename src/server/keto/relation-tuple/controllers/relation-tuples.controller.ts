import { Request, Response } from 'express';
import { inject, injectable } from 'inversify';

import { RelationTuple, RelationTuplePage, RelationTuplePatch, RelationTuplesQuery } from '../../../../package';

import { BaseError } from '../../../crosscutting/common/errors/base-error';

import {
    CreatedHTTPResponse,
    HTTPResponse,
    NoContentHTTPResponse,
} from '../../../crosscutting/http-server/classes/responses';
import { EHTTPMethod } from '../../../crosscutting/http-server/enums/http-method.enum';
import { IHTTPResponse, IHTTPRoute } from '../../../crosscutting/http-server/interfaces';
import { IOryErrorService, OryTokens } from '../../../crosscutting/ory';

import { IRelationTuplesController, IRelationTupleService } from '../interfaces';
import { RelationTuplePatchValidateBody } from '../middlewares/relation-tuple-patch-validate-body.middleware';
import { RelationTupleValidateBody } from '../middlewares/relation-tuple-validate-body.middleware';
import { RelationTuplesValidateQuery } from '../middlewares/relation-tuples-validate-query.middleware';
import { RelationTupleTokens } from '../relation-tuple.tokens';

/** A tuple is its own id: it is deleted with a patch that names it */
@injectable()
export class RelationTuplesController implements IRelationTuplesController {
    public readonly path = '/relation-tuples';
    public routes: IHTTPRoute[];

    constructor(
        @inject(RelationTupleTokens.IRelationTupleService) private readonly relationTupleService: IRelationTupleService,
        @inject(OryTokens.IOryErrorService) private readonly oryErrorService: IOryErrorService,
    ) {
        this.routes = [
            {
                method: EHTTPMethod.GET,
                action: this.list.bind(this),
                path: '',
                permission: 'tuples:view',
                middlewares: {
                    before: [new RelationTuplesValidateQuery()],
                },
            },
            {
                method: EHTTPMethod.POST,
                action: this.create.bind(this),
                path: '',
                // Only administrators: whoever writes tuples can give itself any permission
                middlewares: {
                    before: [new RelationTupleValidateBody()],
                },
            },
            {
                method: EHTTPMethod.PATCH,
                action: this.patch.bind(this),
                path: '',
                // Only administrators: whoever writes tuples can give itself any permission
                middlewares: {
                    before: [new RelationTuplePatchValidateBody()],
                },
            },
        ];
    }

    public async list(req: Request, res: Response) {
        let response: IHTTPResponse<RelationTuplePage | BaseError>;

        try {
            response = new HTTPResponse(await this.relationTupleService.list(req.query as RelationTuplesQuery), {});
        } catch (error) {
            response = await this.oryErrorService.toResponse(error);
        }

        response.reply(res);
    }

    public async create(req: Request, res: Response) {
        let response: IHTTPResponse<RelationTuple | BaseError>;

        try {
            response = new CreatedHTTPResponse(await this.relationTupleService.create(req.body as RelationTuple));
        } catch (error) {
            response = await this.oryErrorService.toResponse(error);
        }

        response.reply(res);
    }

    public async patch(req: Request, res: Response) {
        let response: IHTTPResponse<undefined | BaseError>;

        try {
            await this.relationTupleService.patch(req.body as RelationTuplePatch);
            response = new NoContentHTTPResponse();
        } catch (error) {
            response = await this.oryErrorService.toResponse(error);
        }

        response.reply(res);
    }
}
