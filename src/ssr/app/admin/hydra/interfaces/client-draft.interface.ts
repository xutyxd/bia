import { OAuth2ClientInput } from '@package';

/** A client while it is edited: JSON fields as text, every list present */
export interface IClientDraft extends Required<
    Pick<
        OAuth2ClientInput,
        | 'grantTypes'
        | 'responseTypes'
        | 'redirectUris'
        | 'postLogoutRedirectUris'
        | 'allowedCorsOrigins'
        | 'scope'
        | 'audience'
    >
> {
    clientIdMode: 'auto' | 'manual';
    clientId: string;
    clientName: string;
    owner: string;
    logoUri: string;
    clientUri: string;
    policyUri: string;
    tosUri: string;
    tokenEndpointAuthMethod: NonNullable<OAuth2ClientInput['tokenEndpointAuthMethod']>;
    skipConsent: boolean;
    jwksUri: string;
    jwks: string;
    accessTokenStrategy: NonNullable<OAuth2ClientInput['accessTokenStrategy']> | '';
    backchannelLogoutUri: string;
    frontchannelLogoutUri: string;
    metadata: string;
}
