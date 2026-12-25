import { inject, injectable } from 'inversify';

import { FrontendApi, ResponseError } from '@ory/kratos-client-fetch';

import { Permission } from '../../../package';

import { CommonTokens, IEnvironmentService } from '../../crosscutting/common';
import { IKetoCheck, IKetoService, KetoTokens } from '../../keto';
import { KratosTokens } from '../../kratos/kratos.tokens';

import { toSession } from '../../kratos/session/functions/to-session.function';

import { PERMISSIONS } from '../consts/permissions.const';
import { IAuthService } from '../interfaces/auth.service.interface';

/** Permission of `Resource` each level is */
const RELATIONS = { view: 'read', manage: 'update', grant: 'share' } as const;

@injectable()
export class AuthService implements IAuthService {
    constructor(
        @inject(CommonTokens.IEnvironmentService)
        private readonly environment: Pick<IEnvironmentService, 'ketoApplication'>,
        @inject(KratosTokens.FrontendApi) private readonly frontendApi: Pick<FrontendApi, 'toSession'>,
        @inject(KetoTokens.IKetoService) private readonly ketoService: IKetoService,
    ) {}

    public async session(cookie?: string) {
        if (!cookie) {
            return undefined;
        }

        try {
            const session = toSession(await this.frontendApi.toSession({ cookie }));
            const { active, identity } = session;

            return active && identity ? { ...session, identity } : undefined;
        } catch (error) {
            // Only "there is no session" is an expected error, anything else must not look like it
            if (error instanceof ResponseError && error.response.status === 401) {
                return undefined;
            }

            throw error;
        }
    }

    /** Administrators have the permission `configure` on this app (see namespaces.keto.ts in xuty-dev) */
    public async isAdmin(identityId: string) {
        return this.ketoService.check({
            namespace: 'Application',
            object: this.environment.ketoApplication,
            relation: 'configure',
            subjectId: identityId,
        });
    }

    public async can(identityId: string, permission: Permission | Permission[]) {
        // Administrators do not depend on the tuples of each area, nor on the model of Keto having `Resource`
        if (await this.isAdmin(identityId)) {
            return true;
        }

        const allowed = await this.ketoService.checkAll(
            [permission].flat().map((wanted) => this.toCheck(identityId, wanted)),
        );

        return allowed.includes(true);
    }

    public async permissions(identityId: string) {
        if (await this.isAdmin(identityId)) {
            return { admin: true, permissions: [...PERMISSIONS] };
        }

        const allowed = await this.ketoService.checkAll(
            PERMISSIONS.map((permission) => this.toCheck(identityId, permission)),
        );

        return { admin: false, permissions: PERMISSIONS.filter((_, index) => allowed[index]) };
    }

    public async covers(identityId: string, otherId: string) {
        if (identityId === otherId) {
            return true;
        }

        const [mine, other] = await Promise.all([this.permissions(identityId), this.permissions(otherId)]);

        return (
            mine.admin ||
            (!other.admin && other.permissions.every((permission) => mine.permissions.includes(permission)))
        );
    }

    /** `clients:manage` is the permission `update` on `Resource:<app>/clients` (see namespaces.keto.ts) */
    private toCheck(identityId: string, permission: Permission): IKetoCheck {
        const [area, level] = permission.split(':') as [string, keyof typeof RELATIONS];

        return {
            namespace: 'Resource',
            object: `${this.environment.ketoApplication}/${area}`,
            relation: RELATIONS[level],
            subjectId: identityId,
        };
    }
}
