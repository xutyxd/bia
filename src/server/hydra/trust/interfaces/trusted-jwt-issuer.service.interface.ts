import { TrustedJwtIssuer, TrustedJwtIssuerCreate, TrustedJwtIssuerPage } from '../../../../package';

import { ITrustedJwtIssuerListRequest } from './trusted-jwt-issuer-list-request.interface';

export interface ITrustedJwtIssuerService {
    list: (request: ITrustedJwtIssuerListRequest) => Promise<TrustedJwtIssuerPage>;
    get: (id: string) => Promise<TrustedJwtIssuer>;
    create: (issuer: TrustedJwtIssuerCreate) => Promise<TrustedJwtIssuer>;
    delete: (id: string) => Promise<void>;
}
