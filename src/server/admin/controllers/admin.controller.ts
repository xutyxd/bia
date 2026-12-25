import { inject, injectable } from 'inversify';

import { AccessTokens, IAccessController } from '../../access';
import { AuthTokens, IValidatePermission } from '../../auth';
import { CommonTokens } from '../../crosscutting/common';
import { IHTTPController, IHTTPMiddleware, IHTTPRoute } from '../../crosscutting/http-server/interfaces';
import { HydraTokens, IHydraController } from '../../hydra';
import { IKetoController, KetoTokens } from '../../keto';
import { IKratosController, KratosTokens } from '../../kratos';

import { protect } from '../functions/protect.function';
import { IAdminController } from '../interfaces/admin.controller.interface';

/** Parent of every administration endpoint: every route below it checks its own permission */
@injectable()
export class AdminController implements IAdminController {
    public readonly path = '/api/admin';
    public middlewares: { before: IHTTPMiddleware[] };
    public routes: IHTTPRoute[] = [];
    public subControllers: IHTTPController[];

    constructor(
        @inject(CommonTokens.IValidateOrigin) readonly validateOrigin: IHTTPMiddleware,
        @inject(AuthTokens.IValidateSession) readonly validateSession: IHTTPMiddleware,
        @inject(AuthTokens.IValidatePermission) readonly validatePermission: IValidatePermission,
        @inject(KratosTokens.IKratosController) readonly kratosController: IKratosController,
        @inject(HydraTokens.IHydraController) readonly hydraController: IHydraController,
        @inject(KetoTokens.IKetoController) readonly ketoController: IKetoController,
        @inject(AccessTokens.IAccessController) readonly accessController: IAccessController,
    ) {
        this.middlewares = { before: [validateOrigin, validateSession] };
        this.subControllers = [kratosController, hydraController, ketoController, accessController].map(
            (controller) => protect(controller, validatePermission),
        );
    }
}
