import { inject, injectable } from 'inversify';

import { IdentityApi, ListSessionsExpandEnum } from '@ory/kratos-client-fetch';

import { KratosTokens } from '../../kratos.tokens';
import { nextPageToken } from '../../../crosscutting/ory/functions/next-page-token.function';

import { toSession } from '../functions/to-session.function';
import { ISessionListRequest, ISessionService } from '../interfaces';

const PAGE_SIZE = 25;

@injectable()
export class SessionService implements ISessionService {
    constructor(@inject(KratosTokens.IdentityApi) private readonly identityApi: IdentityApi) {}

    public async list({ active, pageToken }: ISessionListRequest) {
        const response = await this.identityApi.listSessionsRaw({
            pageSize: PAGE_SIZE,
            pageToken,
            active: active && active === 'true',
            expand: [ListSessionsExpandEnum.Identity, ListSessionsExpandEnum.Devices],
        });
        const sessions = await response.value();

        return { data: sessions.map(toSession), nextPageToken: nextPageToken(response.raw) };
    }

    public async listByIdentity(identityId: string, pageToken?: string) {
        const response = await this.identityApi.listIdentitySessionsRaw({
            id: identityId,
            pageSize: PAGE_SIZE,
            pageToken,
        });
        const sessions = await response.value();
        // This endpoint always links a next page, even when there is nothing else
        const hasNext = sessions.length === PAGE_SIZE;

        return { data: sessions.map(toSession), nextPageToken: hasNext ? nextPageToken(response.raw) : undefined };
    }

    public async revoke(id: string) {
        await this.identityApi.disableSession({ id });
    }

    public async revokeByIdentity(identityId: string) {
        await this.identityApi.deleteIdentitySessions({ id: identityId });
    }
}
