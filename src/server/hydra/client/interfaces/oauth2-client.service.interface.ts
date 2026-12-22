import {
    OAuth2Client,
    OAuth2ClientCreated,
    OAuth2ClientInput,
    OAuth2ClientPage,
    OAuth2ClientSecret,
} from '../../../../package';

import { IOAuth2ClientListRequest } from './oauth2-client-list-request.interface';

export interface IOAuth2ClientService {
    list: (request: IOAuth2ClientListRequest) => Promise<OAuth2ClientPage>;
    get: (clientId: string) => Promise<OAuth2Client>;
    create: (input: OAuth2ClientInput) => Promise<OAuth2ClientCreated>;
    update: (clientId: string, input: OAuth2ClientInput) => Promise<OAuth2Client>;
    delete: (clientId: string) => Promise<void>;
    rotateSecret: (clientId: string) => Promise<OAuth2ClientSecret>;
    revokeTokens: (clientId: string) => Promise<void>;
}
