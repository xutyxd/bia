import { Request, Response } from 'express';
import { inject, injectable } from 'inversify';

import { Identity, IdentityUpdate } from '../../../../package';

import { ICurrentSession } from '../../../auth';
import { AuthTokens } from '../../../auth/auth.tokens';

import { audit, changedFields } from '../../../crosscutting/audit';
import { BaseError } from '../../../crosscutting/common/errors/base-error';

import {
    ConflictHTTPResponse,
    HTTPResponse,
    NoContentHTTPResponse,
} from '../../../crosscutting/http-server/classes/responses';
import { EHTTPMethod } from '../../../crosscutting/http-server/enums/http-method.enum';
import {
    IHTTPController,
    IHTTPMiddleware,
    IHTTPResponse,
    IHTTPRoute,
} from '../../../crosscutting/http-server/interfaces';
import { IOryErrorService, OryTokens } from '../../../crosscutting/ory';

import { IdentityTokens } from '../identity.tokens';
import {
    IIdentityController,
    IIdentityRecoveryCodeController,
    IIdentityService,
    IIdentitySessionsController,
} from '../interfaces';
import { IdentityUpdateValidateBody } from '../middlewares/identity-update-validate-body.middleware';
import { IdentityValidateParams } from '../middlewares/identity-validate-params.middleware';

@injectable()
export class IdentityController implements IIdentityController {
    public readonly path = '/:identityId';
    public middlewares = {
        before: [new IdentityValidateParams()],
    };
    public routes: IHTTPRoute[];
    public subControllers: IHTTPController[];

    constructor(
        @inject(IdentityTokens.IIdentityService) private readonly identityService: IIdentityService,
        @inject(IdentityTokens.IIdentityRecoveryCodeController)
        readonly identityRecoveryCodeController: IIdentityRecoveryCodeController,
        @inject(IdentityTokens.IIdentitySessionsController)
        readonly identitySessionsController: IIdentitySessionsController,
        @inject(AuthTokens.IValidateTarget) readonly validateTarget: IHTTPMiddleware,
        @inject(OryTokens.IOryErrorService) private readonly oryErrorService: IOryErrorService,
    ) {
        this.routes = [
            {
                method: EHTTPMethod.GET,
                action: this.get.bind(this),
                path: '',
                audit: 'identity.view',
                permission: 'identities:view',
            },
            {
                method: EHTTPMethod.PUT,
                action: this.update.bind(this),
                path: '',
                audit: 'identity.update',
                permission: 'identities:manage',
                middlewares: {
                    before: [new IdentityUpdateValidateBody(), validateTarget],
                },
            },
            {
                method: EHTTPMethod.DELETE,
                action: this.delete.bind(this),
                path: '',
                audit: 'identity.delete',
                permission: 'identities:manage',
                middlewares: {
                    before: [validateTarget],
                },
            },
        ];
        this.subControllers = [identityRecoveryCodeController, identitySessionsController];
    }

    /** Administrators can not lock themselves out */
    private isCurrent(identityId: string, res: Response) {
        return (res.locals['session'] as ICurrentSession).identity.id === identityId;
    }

    private changed(before: Identity, after: Identity) {
        return changedFields({ ...before.traits, state: before.state }, { ...after.traits, state: after.state });
    }

    public async get(req: Request, res: Response) {
        let response: IHTTPResponse<Identity | BaseError>;
        const { identityId } = req.params as { identityId: string };

        try {
            const identity = await this.identityService.get(identityId);
            response = new HTTPResponse(identity, {});
        } catch (error) {
            response = await this.oryErrorService.toResponse(error);
        }

        response.reply(res);
    }

    public async update(req: Request, res: Response) {
        let response: IHTTPResponse<Identity | BaseError>;
        const { identityId } = req.params as { identityId: string };
        const body = req.body as IdentityUpdate;

        if (body.state === 'inactive' && this.isCurrent(identityId, res)) {
            new ConflictHTTPResponse('You can not deactivate your own identity.').reply(res);
            return;
        }

        try {
            const before = await this.identityService.get(identityId);
            const identity = await this.identityService.update(identityId, body);

            audit(res, { state: identity.state, changed: this.changed(before, identity) });
            response = new HTTPResponse(identity, {});
        } catch (error) {
            response = await this.oryErrorService.toResponse(error);
        }

        response.reply(res);
    }

    public async delete(req: Request, res: Response) {
        let response: IHTTPResponse<undefined | BaseError>;
        const { identityId } = req.params as { identityId: string };

        if (this.isCurrent(identityId, res)) {
            new ConflictHTTPResponse('You can not delete your own identity.').reply(res);
            return;
        }

        try {
            await this.identityService.delete(identityId);
            response = new NoContentHTTPResponse();
        } catch (error) {
            response = await this.oryErrorService.toResponse(error);
        }

        response.reply(res);
    }
}
