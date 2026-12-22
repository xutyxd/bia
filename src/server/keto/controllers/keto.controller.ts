import { inject, injectable } from 'inversify';

import { IHTTPController, IHTTPRoute } from '../../crosscutting/http-server/interfaces';

import { INamespacesController, NamespaceTokens } from '../namespace';
import { ICheckController, IExpandController, PermissionTokens } from '../permission';
import { IRelationTuplesController, RelationTupleTokens } from '../relation-tuple';

import { IKetoController } from '../interfaces/keto.controller.interface';

/** Administration of Keto: relation tuples and tools to understand the permissions */
@injectable()
export class KetoController implements IKetoController {
    public readonly path = '/keto';
    public routes: IHTTPRoute[] = [];
    public subControllers: IHTTPController[];

    constructor(
        @inject(RelationTupleTokens.IRelationTuplesController)
        readonly relationTuplesController: IRelationTuplesController,
        @inject(PermissionTokens.ICheckController) readonly checkController: ICheckController,
        @inject(PermissionTokens.IExpandController) readonly expandController: IExpandController,
        @inject(NamespaceTokens.INamespacesController) readonly namespacesController: INamespacesController,
    ) {
        this.subControllers = [relationTuplesController, checkController, expandController, namespacesController];
    }
}
