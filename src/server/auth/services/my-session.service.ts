import { inject, injectable } from 'inversify';

import { FrontendApi } from '@ory/kratos-client-fetch';

import { KratosTokens } from '../../kratos/kratos.tokens';
import { toSession } from '../../kratos/session/functions/to-session.function';

import { IMySessionService } from '../interfaces/my-session.service.interface';

/** Maximum of Kratos: nobody has so many sessions open, so there is no need to paginate them */
const PAGE_SIZE = 250;

@injectable()
export class MySessionService implements IMySessionService {
    constructor(
        @inject(KratosTokens.FrontendApi)
        private readonly frontendApi: Pick<
            FrontendApi,
            'listMySessions' | 'disableMyOtherSessions' | 'disableMySession'
        >,
    ) {}

    public async listOthers(cookie?: string) {
        // Kratos leaves out the session of the request
        const sessions = await this.frontendApi.listMySessions({ cookie, perPage: PAGE_SIZE });

        return sessions.map(toSession);
    }

    public async revokeOthers(cookie?: string) {
        await this.frontendApi.disableMyOtherSessions({ cookie });
    }

    public async revoke(id: string, cookie?: string) {
        await this.frontendApi.disableMySession({ id, cookie });
    }
}
