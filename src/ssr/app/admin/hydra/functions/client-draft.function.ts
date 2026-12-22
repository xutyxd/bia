import { OAuth2Client, OAuth2ClientInput } from '@package';

import { parseJsonObject } from '@common/functions/parse-json.function';

import { IClientDraft } from '../interfaces/client-draft.interface';

const json = (value: unknown) => (value === undefined ? '' : JSON.stringify(value, null, 2));
const texts = (items: string[]) => items.map((item) => item.trim()).filter(Boolean);

/** Draft of a new client: what most web applications need */
export function newClientDraft(): IClientDraft {
    return {
        clientIdMode: 'auto',
        clientId: '',
        clientName: '',
        owner: '',
        logoUri: '',
        clientUri: '',
        policyUri: '',
        tosUri: '',
        grantTypes: ['authorization_code', 'refresh_token'],
        responseTypes: ['code'],
        tokenEndpointAuthMethod: 'client_secret_basic',
        skipConsent: false,
        redirectUris: [],
        postLogoutRedirectUris: [],
        allowedCorsOrigins: [],
        scope: ['openid', 'offline_access'],
        audience: [],
        jwksUri: '',
        jwks: '',
        accessTokenStrategy: '',
        backchannelLogoutUri: '',
        frontchannelLogoutUri: '',
        metadata: '',
    };
}

export function toClientDraft(client: OAuth2Client): IClientDraft {
    return {
        clientIdMode: 'manual',
        clientId: client.clientId,
        clientName: client.clientName ?? '',
        owner: client.owner ?? '',
        logoUri: client.logoUri ?? '',
        clientUri: client.clientUri ?? '',
        policyUri: client.policyUri ?? '',
        tosUri: client.tosUri ?? '',
        grantTypes: [...client.grantTypes],
        responseTypes: [...client.responseTypes],
        tokenEndpointAuthMethod: client.tokenEndpointAuthMethod,
        skipConsent: client.skipConsent,
        redirectUris: [...client.redirectUris],
        postLogoutRedirectUris: [...client.postLogoutRedirectUris],
        allowedCorsOrigins: [...client.allowedCorsOrigins],
        scope: [...client.scope],
        audience: [...client.audience],
        jwksUri: client.jwksUri ?? '',
        jwks: json(client.jwks),
        accessTokenStrategy: client.accessTokenStrategy ?? '',
        backchannelLogoutUri: client.backchannelLogoutUri ?? '',
        frontchannelLogoutUri: client.frontchannelLogoutUri ?? '',
        metadata: client.metadata && Object.keys(client.metadata).length ? json(client.metadata) : '',
    };
}

/** What the API gets. Throws a SyntaxError when a JSON field is not an object */
export function toClientInput(draft: IClientDraft): OAuth2ClientInput {
    return {
        clientId: draft.clientIdMode === 'manual' && draft.clientId.trim() ? draft.clientId.trim() : undefined,
        clientName: draft.clientName.trim(),
        owner: draft.owner.trim(),
        logoUri: draft.logoUri.trim(),
        clientUri: draft.clientUri.trim(),
        policyUri: draft.policyUri.trim(),
        tosUri: draft.tosUri.trim(),
        grantTypes: draft.grantTypes,
        responseTypes: draft.responseTypes,
        tokenEndpointAuthMethod: draft.tokenEndpointAuthMethod,
        skipConsent: draft.skipConsent,
        redirectUris: texts(draft.redirectUris),
        postLogoutRedirectUris: texts(draft.postLogoutRedirectUris),
        allowedCorsOrigins: texts(draft.allowedCorsOrigins),
        scope: draft.scope,
        audience: draft.audience,
        jwksUri: draft.jwksUri.trim(),
        jwks: parseJsonObject(draft.jwks) as OAuth2ClientInput['jwks'],
        accessTokenStrategy: draft.accessTokenStrategy || undefined,
        backchannelLogoutUri: draft.backchannelLogoutUri.trim(),
        frontchannelLogoutUri: draft.frontchannelLogoutUri.trim(),
        metadata: parseJsonObject(draft.metadata),
    };
}
