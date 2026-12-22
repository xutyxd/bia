import { Identity, IdentityCreate, IdentityPage, IdentityUpdate, RecoveryCode } from '../../../../package';

import { IIdentityListRequest } from './identity-list-request.interface';

export interface IIdentityService {
    list: (request: IIdentityListRequest) => Promise<IdentityPage>;
    get: (id: string) => Promise<Identity>;
    create: (identity: IdentityCreate) => Promise<Identity>;
    update: (id: string, identity: IdentityUpdate) => Promise<Identity>;
    delete: (id: string) => Promise<void>;
    recoveryCode: (id: string) => Promise<RecoveryCode>;
}
