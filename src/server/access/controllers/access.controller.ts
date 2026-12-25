import { Request, Response } from 'express';
import { inject, injectable } from 'inversify';

import {
    Access,
    AccessAreaName,
    AccessIdentity,
    AccessProfileSave,
    AccessUpdate,
    RelationTuplePatch,
} from '../../../package';

import { AuthTokens, IAuthService, ICurrentSession } from '../../auth';
import { GRANT_PERMISSIONS } from '../../auth/consts/permissions.const';

import { audit } from '../../crosscutting/audit';
import { CommonTokens, IEnvironmentService } from '../../crosscutting/common';
import { BaseError } from '../../crosscutting/common/errors/base-error';

import {
    BadRequestHTTPResponse,
    ForbiddenHTTPResponse,
    HTTPResponse,
    NoContentHTTPResponse,
} from '../../crosscutting/http-server/classes/responses';
import { EHTTPMethod } from '../../crosscutting/http-server/enums/http-method.enum';
import { IHTTPResponse, IHTTPRoute } from '../../crosscutting/http-server/interfaces';
import { IOryErrorService, OryTokens } from '../../crosscutting/ory';

import { toAuditTuple } from '../../keto/relation-tuple/functions/to-audit-tuple.function';
import { IdentityValidateParams } from '../../kratos/identity/middlewares/identity-validate-params.middleware';

import { AccessTokens } from '../access.tokens';
import { UnknownProfileError } from '../errors/unknown-profile.error';
import { canGrant } from '../functions/can-grant.function';
import { IAccessController, IAccessService } from '../interfaces';
import { AccessIdentitiesValidateQuery } from '../middlewares/access-identities-validate-query.middleware';
import { AccessProfileValidateBody } from '../middlewares/access-profile-validate-body.middleware';
import { AccessProfileValidateParams } from '../middlewares/access-profile-validate-params.middleware';
import { AccessUpdateValidateBody } from '../middlewares/access-update-validate-body.middleware';

/** Who can use each area of this administration */
@injectable()
export class AccessController implements IAccessController {
    public readonly path = '/access';
    public routes: IHTTPRoute[];

    constructor(
        @inject(AccessTokens.IAccessService) private readonly accessService: IAccessService,
        @inject(AuthTokens.IAuthService) private readonly authService: Pick<IAuthService, 'permissions'>,
        @inject(CommonTokens.IEnvironmentService)
        private readonly environment: Pick<IEnvironmentService, 'ketoApplication'>,
        @inject(OryTokens.IOryErrorService) private readonly oryErrorService: IOryErrorService,
    ) {
        this.routes = [
            {
                method: EHTTPMethod.GET,
                action: this.get.bind(this),
                path: '',
                permission: GRANT_PERMISSIONS,
            },
            {
                method: EHTTPMethod.GET,
                action: this.search.bind(this),
                path: '/identities',
                permission: GRANT_PERMISSIONS,
                middlewares: {
                    before: [new AccessIdentitiesValidateQuery()],
                },
            },
            {
                method: EHTTPMethod.PUT,
                action: this.update.bind(this),
                path: '/identities/:identityId',
                audit: 'access.update',
                // Which areas and levels is decided with the tuples it would change
                permission: GRANT_PERMISSIONS,
                middlewares: {
                    before: [new IdentityValidateParams(), new AccessUpdateValidateBody()],
                },
            },
            {
                method: EHTTPMethod.PUT,
                action: this.saveProfile.bind(this),
                path: '/profiles/:profile',
                audit: 'access.update',
                // Only administrators: a profile can give any area, and to several people at once
                middlewares: {
                    before: [new AccessProfileValidateParams(), new AccessProfileValidateBody()],
                },
            },
            {
                method: EHTTPMethod.DELETE,
                action: this.deleteProfile.bind(this),
                path: '/profiles/:profile',
                audit: 'access.update',
                // Only administrators, like saving it
                middlewares: {
                    before: [new AccessProfileValidateParams()],
                },
            },
        ];
    }

    private permissions(res: Response) {
        return this.authService.permissions((res.locals['session'] as ICurrentSession).identity.id);
    }

    /** Each tuple gives or takes a permission: each one has its line, like when they are written by hand */
    private audit(res: Response, changes: RelationTuplePatch) {
        audit(
            res,
            ...changes.map(({ action, tuple }) => ({
                action: action === 'insert' ? ('tuple.create' as const) : ('tuple.delete' as const),
                ...toAuditTuple(tuple),
            })),
        );
    }

    private async toErrorResponse(error: unknown) {
        return error instanceof UnknownProfileError
            ? new BadRequestHTTPResponse([], error.message)
            : this.oryErrorService.toResponse(error);
    }

    public async get(_req: Request, res: Response) {
        let response: IHTTPResponse<Access | BaseError>;

        try {
            const { admin, permissions } = await this.permissions(res);
            const areas = GRANT_PERMISSIONS.filter((permission) => permissions.includes(permission)).map(
                (permission) => permission.split(':')[0] as AccessAreaName,
            );

            response = new HTTPResponse(await this.accessService.get(admin ? undefined : areas), {});
        } catch (error) {
            response = await this.toErrorResponse(error);
        }

        response.reply(res);
    }

    public async search(req: Request, res: Response) {
        let response: IHTTPResponse<AccessIdentity[] | BaseError>;
        const { search } = req.query as { search: string };

        try {
            response = new HTTPResponse(await this.accessService.search(search), {});
        } catch (error) {
            response = await this.toErrorResponse(error);
        }

        response.reply(res);
    }

    public async update(req: Request, res: Response) {
        let response: IHTTPResponse<undefined | BaseError>;
        const { identityId } = req.params as { identityId: string };
        const body = req.body as AccessUpdate;

        try {
            const { admin, permissions } = await this.permissions(res);

            if (!admin && body.profiles) {
                new ForbiddenHTTPResponse('Only administrators can give profiles.').reply(res);
                return;
            }

            const changes = await this.accessService.planIdentity(identityId, body);
            const allowed =
                admin ||
                changes.every(({ tuple }) => canGrant(this.environment.ketoApplication, permissions, tuple));

            this.audit(res, changes);

            if (!allowed) {
                new ForbiddenHTTPResponse('You can not give or take away that access.').reply(res);
                return;
            }

            await this.accessService.apply(changes);
            response = new NoContentHTTPResponse();
        } catch (error) {
            response = await this.toErrorResponse(error);
        }

        response.reply(res);
    }

    public async saveProfile(req: Request, res: Response) {
        let response: IHTTPResponse<undefined | BaseError>;
        const { profile } = req.params as { profile: string };
        const { levels } = req.body as AccessProfileSave;

        if (Object.values(levels).every((level) => level === 'none')) {
            new BadRequestHTTPResponse([], 'A profile has to give access to some area.').reply(res);
            return;
        }

        try {
            const changes = await this.accessService.planProfile(profile, levels);

            this.audit(res, changes);
            await this.accessService.apply(changes);
            response = new NoContentHTTPResponse();
        } catch (error) {
            response = await this.toErrorResponse(error);
        }

        response.reply(res);
    }

    public async deleteProfile(req: Request, res: Response) {
        let response: IHTTPResponse<undefined | BaseError>;
        const { profile } = req.params as { profile: string };

        try {
            const changes = await this.accessService.planProfileDeletion(profile);

            this.audit(res, changes);
            await this.accessService.apply(changes);
            response = new NoContentHTTPResponse();
        } catch (error) {
            response = await this.toErrorResponse(error);
        }

        response.reply(res);
    }
}
