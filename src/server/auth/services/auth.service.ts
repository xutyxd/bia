import { inject, injectable } from 'inversify';

import { FrontendApi, ResponseError } from '@ory/kratos-client-fetch';

import { CommonTokens, IEnvironmentService } from '../../crosscutting/common';
import { IKetoService, KetoTokens } from '../../keto';
import { KratosTokens } from '../../kratos/kratos.tokens';

import { toSession } from '../../kratos/session/functions/to-session.function';

import { IAuthService } from '../interfaces/auth.service.interface';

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
}
