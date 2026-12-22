import { inject, injectable } from 'inversify';

import { IHTTPController, IHTTPRoute } from '../../crosscutting/http-server/interfaces';

import { IdentityTokens, IIdentitiesController } from '../identity';
import { IMessagesController, MessageTokens } from '../message';
import { ISchemasController, SchemaTokens } from '../schema';
import { ISessionsController, SessionTokens } from '../session';

import { IKratosController } from '../interfaces/kratos.controller.interface';

/** Administration of Kratos: identities and what hangs from them */
@injectable()
export class KratosController implements IKratosController {
    public readonly path = '/kratos';
    public routes: IHTTPRoute[] = [];
    public subControllers: IHTTPController[];

    constructor(
        @inject(IdentityTokens.IIdentitiesController) readonly identitiesController: IIdentitiesController,
        @inject(SessionTokens.ISessionsController) readonly sessionsController: ISessionsController,
        @inject(MessageTokens.IMessagesController) readonly messagesController: IMessagesController,
        @inject(SchemaTokens.ISchemasController) readonly schemasController: ISchemasController,
    ) {
        this.subControllers = [identitiesController, sessionsController, messagesController, schemasController];
    }
}
