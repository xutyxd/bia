import { SessionPage } from '../../../../package';

import { ISessionListRequest } from './session-list-request.interface';

export interface ISessionService {
    list: (request: ISessionListRequest) => Promise<SessionPage>;
    listByIdentity: (identityId: string, pageToken?: string) => Promise<SessionPage>;
    revoke: (id: string) => Promise<void>;
    revokeByIdentity: (identityId: string) => Promise<void>;
}
