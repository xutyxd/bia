import createClient, { type Client } from 'openapi-fetch';

import type { paths } from '../../openapi/specification';

import type { IBiaApiClientOptions } from '../interfaces/bia-api-client-options.interface';

import type { Access } from '../types/access/access.type';
import type { AccessIdentity } from '../types/access/access-identity.type';
import type { AccessProfileSave } from '../types/access/access-profile-save.type';
import type { AccessUpdate } from '../types/access/access-update.type';
import type { Flow } from '../types/kratos/flow.type';
import type { FlowError } from '../types/kratos/flow-error.type';
import type { FlowType } from '../types/kratos/flow-type.type';
import type { HealthCheck } from '../types/health-check.type';
import type { IdentitiesQuery } from '../types/kratos/identities-query.type';
import type { Identity } from '../types/kratos/identity.type';
import type { IdentityCreate } from '../types/kratos/identity-create.type';
import type { IdentityPage } from '../types/kratos/identity-page.type';
import type { IdentitySchema } from '../types/kratos/identity-schema.type';
import type { IdentitySessionsQuery } from '../types/kratos/identity-sessions-query.type';
import type { IdentityUpdate } from '../types/kratos/identity-update.type';
import type { Me } from '../types/me.type';
import type { MeSessions } from '../types/me-sessions.type';
import type { MessagePage } from '../types/kratos/message-page.type';
import type { MessagesQuery } from '../types/kratos/messages-query.type';
import type { RecoveryCode } from '../types/kratos/recovery-code.type';
import type { SessionPage } from '../types/kratos/session-page.type';
import type { SessionsQuery } from '../types/kratos/sessions-query.type';

import type { ConsentSessionPage } from '../types/hydra/consent-session-page.type';
import type { ExpandQuery } from '../types/keto/expand-query.type';
import type { ExpandTree } from '../types/keto/expand-tree.type';
import type { IntrospectedToken } from '../types/hydra/introspected-token.type';
import type { JsonWebKey } from '../types/hydra/json-web-key.type';
import type { JsonWebKeyCreate } from '../types/hydra/json-web-key-create.type';
import type { JsonWebKeySet } from '../types/hydra/json-web-key-set.type';
import type { KetoNamespace } from '../types/keto/keto-namespace.type';
import type { OAuth2Client } from '../types/hydra/oauth2-client.type';
import type { OAuth2ClientCreated } from '../types/hydra/oauth2-client-created.type';
import type { OAuth2ClientInput } from '../types/hydra/oauth2-client-input.type';
import type { OAuth2ClientPage } from '../types/hydra/oauth2-client-page.type';
import type { OAuth2ClientSecret } from '../types/hydra/oauth2-client-secret.type';
import type { OAuth2ClientsQuery } from '../types/hydra/oauth2-clients-query.type';
import type { OAuth2ConsentAccept } from '../types/hydra/oauth2-consent-accept.type';
import type { OAuth2ConsentRequest } from '../types/hydra/oauth2-consent-request.type';
import type { OAuth2LoginRequest } from '../types/hydra/oauth2-login-request.type';
import type { OAuth2LogoutRequest } from '../types/hydra/oauth2-logout-request.type';
import type { OAuth2Redirect } from '../types/hydra/oauth2-redirect.type';
import type { PermissionCheck } from '../types/keto/permission-check.type';
import type { PermissionCheckBatch } from '../types/keto/permission-check-batch.type';
import type { PermissionCheckBatchResult } from '../types/keto/permission-check-batch-result.type';
import type { PermissionCheckResult } from '../types/keto/permission-check-result.type';
import type { RelationGraph } from '../types/keto/relation-graph.type';
import type { RelationGraphQuery } from '../types/keto/relation-graph-query.type';
import type { RelationTuple } from '../types/keto/relation-tuple.type';
import type { RelationTuplePage } from '../types/keto/relation-tuple-page.type';
import type { RelationTuplePatch } from '../types/keto/relation-tuple-patch.type';
import type { RelationTuplesQuery } from '../types/keto/relation-tuples-query.type';
import type { TokenIntrospection } from '../types/hydra/token-introspection.type';
import type { TrustedJwtIssuer } from '../types/hydra/trusted-jwt-issuer.type';
import type { TrustedJwtIssuerCreate } from '../types/hydra/trusted-jwt-issuer-create.type';
import type { TrustedJwtIssuerPage } from '../types/hydra/trusted-jwt-issuer-page.type';
import type { TrustedJwtIssuersQuery } from '../types/hydra/trusted-jwt-issuers-query.type';

import { BiaApiError } from './bia-api-error.class';

/**
 * Client of the API of bia, for any frontend or server. The user is the one of the session cookie of Kratos.
 * Calls that are not successful are rejected with an `BiaApiError`.
 */
export class BiaApiClient {
    private client: Client<paths>;

    constructor(baseUrl: string, { cookie, onUnauthenticated }: IBiaApiClientOptions = {}) {
        this.client = createClient<paths>({
            baseUrl,
            // Other frontends live in another subdomain
            credentials: 'include',
            headers: cookie ? { cookie } : {},
        });

        this.client.use({
            onResponse: ({ response, schemaPath }) => {
                if (response.status === 401) {
                    onUnauthenticated?.(schemaPath);
                }
            },
        });
    }

    /** Data of a successful answer */
    private async unwrap<T>(call: Promise<{ data?: T; error?: unknown; response: Response }>): Promise<T> {
        const { data, error, response } = await call;

        if (!response.ok) {
            throw new BiaApiError(response.status, (error as { reason?: string } | undefined)?.reason);
        }

        return data as T;
    }

    public healthCheck() {
        return this.unwrap<HealthCheck>(this.client.GET('/health-check'));
    }

    /** User of the session */
    public me = {
        get: () => this.unwrap<Me>(this.client.GET('/api/me')),
        sessions: () => this.unwrap<MeSessions>(this.client.GET('/api/me/sessions')),
        revokeSession: (sessionId: string) =>
            this.unwrap<void>(this.client.DELETE('/api/me/sessions/{sessionId}', { params: { path: { sessionId } } })),
        revokeOtherSessions: () => this.unwrap<void>(this.client.DELETE('/api/me/sessions')),
    };

    /** Kratos flows, to render their forms */
    public selfService = {
        flow: (type: FlowType, flowId: string) =>
            this.unwrap<Flow>(
                this.client.GET('/api/self-service/{type}/{flowId}', { params: { path: { type, flowId } } }),
            ),
        error: (errorId: string) =>
            this.unwrap<FlowError>(
                this.client.GET('/api/self-service-errors/{errorId}', { params: { path: { errorId } } }),
            ),
    };

    /**
     * Screens of the OAuth2 provider (Hydra sends the browser to them with a challenge).
     * Accepting or rejecting answers where the browser has to go next.
     */
    public oauth2 = {
        login: {
            get: (challenge: string) =>
                this.unwrap<OAuth2LoginRequest>(
                    this.client.GET('/api/oauth2/login', { params: { query: { challenge } } }),
                ),
            /** Logs the user of the session in the application */
            accept: (challenge: string) =>
                this.unwrap<OAuth2Redirect>(this.client.POST('/api/oauth2/login/accept', { body: { challenge } })),
            reject: (challenge: string) =>
                this.unwrap<OAuth2Redirect>(this.client.POST('/api/oauth2/login/reject', { body: { challenge } })),
        },
        consent: {
            /** Only for the user it belongs to */
            get: (challenge: string) =>
                this.unwrap<OAuth2ConsentRequest>(
                    this.client.GET('/api/oauth2/consent', { params: { query: { challenge } } }),
                ),
            accept: (body: OAuth2ConsentAccept) =>
                this.unwrap<OAuth2Redirect>(this.client.POST('/api/oauth2/consent/accept', { body })),
            reject: (challenge: string) =>
                this.unwrap<OAuth2Redirect>(this.client.POST('/api/oauth2/consent/reject', { body: { challenge } })),
        },
        logout: {
            get: (challenge: string) =>
                this.unwrap<OAuth2LogoutRequest>(
                    this.client.GET('/api/oauth2/logout', { params: { query: { challenge } } }),
                ),
            /** Also closes the session of the browser */
            accept: (challenge: string) =>
                this.unwrap<OAuth2Redirect>(this.client.POST('/api/oauth2/logout/accept', { body: { challenge } })),
            reject: (challenge: string) =>
                this.unwrap<OAuth2Redirect>(this.client.POST('/api/oauth2/logout/reject', { body: { challenge } })),
        },
    };

    /** Only for administrators */
    public admin = {
        /** Identities and what hangs from them */
        kratos: {
            identities: {
                list: (query: IdentitiesQuery = {}) =>
                    this.unwrap<IdentityPage>(this.client.GET('/api/admin/kratos/identities', { params: { query } })),
                get: (identityId: string) =>
                    this.unwrap<Identity>(
                        this.client.GET('/api/admin/kratos/identities/{identityId}', {
                            params: { path: { identityId } },
                        }),
                    ),
                create: (body: IdentityCreate) =>
                    this.unwrap<Identity>(this.client.POST('/api/admin/kratos/identities', { body })),
                update: (identityId: string, body: IdentityUpdate) =>
                    this.unwrap<Identity>(
                        this.client.PUT('/api/admin/kratos/identities/{identityId}', {
                            params: { path: { identityId } },
                            body,
                        }),
                    ),
                delete: (identityId: string) =>
                    this.unwrap<void>(
                        this.client.DELETE('/api/admin/kratos/identities/{identityId}', {
                            params: { path: { identityId } },
                        }),
                    ),
                createRecoveryCode: (identityId: string) =>
                    this.unwrap<RecoveryCode>(
                        this.client.POST('/api/admin/kratos/identities/{identityId}/recovery-code', {
                            params: { path: { identityId } },
                        }),
                    ),
                sessions: (identityId: string, query: IdentitySessionsQuery = {}) =>
                    this.unwrap<SessionPage>(
                        this.client.GET('/api/admin/kratos/identities/{identityId}/sessions', {
                            params: { path: { identityId }, query },
                        }),
                    ),
                revokeSessions: (identityId: string) =>
                    this.unwrap<void>(
                        this.client.DELETE('/api/admin/kratos/identities/{identityId}/sessions', {
                            params: { path: { identityId } },
                        }),
                    ),
            },
            sessions: {
                list: (query: SessionsQuery = {}) =>
                    this.unwrap<SessionPage>(this.client.GET('/api/admin/kratos/sessions', { params: { query } })),
                revoke: (sessionId: string) =>
                    this.unwrap<void>(
                        this.client.DELETE('/api/admin/kratos/sessions/{sessionId}', {
                            params: { path: { sessionId } },
                        }),
                    ),
            },
            messages: {
                list: (query: MessagesQuery = {}) =>
                    this.unwrap<MessagePage>(this.client.GET('/api/admin/kratos/messages', { params: { query } })),
            },
            schemas: {
                list: () => this.unwrap<IdentitySchema[]>(this.client.GET('/api/admin/kratos/schemas')),
            },
        },

        /** OAuth2 and OpenID Connect */
        hydra: {
            clients: {
                list: (query: OAuth2ClientsQuery = {}) =>
                    this.unwrap<OAuth2ClientPage>(this.client.GET('/api/admin/hydra/clients', { params: { query } })),
                get: (clientId: string) =>
                    this.unwrap<OAuth2Client>(
                        this.client.GET('/api/admin/hydra/clients/{clientId}', { params: { path: { clientId } } }),
                    ),
                /** The secret, when there is one, is only in this answer */
                create: (body: OAuth2ClientInput) =>
                    this.unwrap<OAuth2ClientCreated>(this.client.POST('/api/admin/hydra/clients', { body })),
                /** Replaces the whole configuration. The secret is kept */
                update: (clientId: string, body: OAuth2ClientInput) =>
                    this.unwrap<OAuth2Client>(
                        this.client.PUT('/api/admin/hydra/clients/{clientId}', {
                            params: { path: { clientId } },
                            body,
                        }),
                    ),
                delete: (clientId: string) =>
                    this.unwrap<void>(
                        this.client.DELETE('/api/admin/hydra/clients/{clientId}', { params: { path: { clientId } } }),
                    ),
                /** New secret, shown only once: the old one stops working */
                rotateSecret: (clientId: string) =>
                    this.unwrap<OAuth2ClientSecret>(
                        this.client.POST('/api/admin/hydra/clients/{clientId}/secret', {
                            params: { path: { clientId } },
                        }),
                    ),
                revokeTokens: (clientId: string) =>
                    this.unwrap<void>(
                        this.client.DELETE('/api/admin/hydra/clients/{clientId}/tokens', {
                            params: { path: { clientId } },
                        }),
                    ),
            },
            /** What Hydra keeps of a user (its subject is the id of the identity) */
            subjects: {
                consents: (subject: string, query: { pageToken?: string } = {}) =>
                    this.unwrap<ConsentSessionPage>(
                        this.client.GET('/api/admin/hydra/subjects/{subject}/consents', {
                            params: { path: { subject }, query },
                        }),
                    ),
                /** Without client, every consent. Tokens issued with them are revoked too */
                revokeConsents: (subject: string, clientId?: string) =>
                    this.unwrap<void>(
                        this.client.DELETE('/api/admin/hydra/subjects/{subject}/consents', {
                            params: { path: { subject }, query: { clientId } },
                        }),
                    ),
                revokeLoginSessions: (subject: string) =>
                    this.unwrap<void>(
                        this.client.DELETE('/api/admin/hydra/subjects/{subject}/login-sessions', {
                            params: { path: { subject } },
                        }),
                    ),
            },
            keys: {
                list: () => this.unwrap<JsonWebKeySet[]>(this.client.GET('/api/admin/hydra/keys')),
                create: (set: string, body: JsonWebKeyCreate) =>
                    this.unwrap<JsonWebKey>(
                        this.client.POST('/api/admin/hydra/keys/{set}', { params: { path: { set } }, body }),
                    ),
                delete: (set: string, kid: string) =>
                    this.unwrap<void>(
                        this.client.DELETE('/api/admin/hydra/keys/{set}/{kid}', { params: { path: { set, kid } } }),
                    ),
            },
            trustedIssuers: {
                list: (query: TrustedJwtIssuersQuery = {}) =>
                    this.unwrap<TrustedJwtIssuerPage>(
                        this.client.GET('/api/admin/hydra/trusted-issuers', { params: { query } }),
                    ),
                get: (issuerId: string) =>
                    this.unwrap<TrustedJwtIssuer>(
                        this.client.GET('/api/admin/hydra/trusted-issuers/{issuerId}', {
                            params: { path: { issuerId } },
                        }),
                    ),
                create: (body: TrustedJwtIssuerCreate) =>
                    this.unwrap<TrustedJwtIssuer>(this.client.POST('/api/admin/hydra/trusted-issuers', { body })),
                delete: (issuerId: string) =>
                    this.unwrap<void>(
                        this.client.DELETE('/api/admin/hydra/trusted-issuers/{issuerId}', {
                            params: { path: { issuerId } },
                        }),
                    ),
            },
            tokens: {
                introspect: (body: TokenIntrospection) =>
                    this.unwrap<IntrospectedToken>(this.client.POST('/api/admin/hydra/tokens/introspect', { body })),
            },
        },
        /** Permissions */
        keto: {
            relationTuples: {
                list: (query: RelationTuplesQuery = {}) =>
                    this.unwrap<RelationTuplePage>(
                        this.client.GET('/api/admin/keto/relation-tuples', { params: { query } }),
                    ),
                create: (body: RelationTuple) =>
                    this.unwrap<RelationTuple>(this.client.POST('/api/admin/keto/relation-tuples', { body })),
                /** Every change is applied, or none */
                patch: (body: RelationTuplePatch) =>
                    this.unwrap<void>(this.client.PATCH('/api/admin/keto/relation-tuples', { body })),
                delete: (tuple: RelationTuple) =>
                    this.unwrap<void>(
                        this.client.PATCH('/api/admin/keto/relation-tuples', { body: [{ action: 'delete', tuple }] }),
                    ),
            },
            check: (body: PermissionCheck) =>
                this.unwrap<PermissionCheckResult>(this.client.POST('/api/admin/keto/check', { body })),
            /** Up to 200 checks. One answer per check, in the same order */
            checkBatch: (body: PermissionCheckBatch) =>
                this.unwrap<PermissionCheckBatchResult>(this.client.POST('/api/admin/keto/check/batch', { body })),
            /** Every tuple, or what reaches an object or subject and what it reaches */
            graph: (query: RelationGraphQuery = {}) =>
                this.unwrap<RelationGraph>(this.client.GET('/api/admin/keto/graph', { params: { query } })),
            expand: (query: ExpandQuery) =>
                this.unwrap<ExpandTree>(this.client.GET('/api/admin/keto/expand', { params: { query } })),
            namespaces: () => this.unwrap<KetoNamespace[]>(this.client.GET('/api/admin/keto/namespaces')),
        },
        /** Who can use each area of the administration. For administrators and who can grant some area */
        access: {
            get: () => this.unwrap<Access>(this.client.GET('/api/admin/access')),
            /** Only id and name: it does not need the permission to view identities */
            search: (search: string) =>
                this.unwrap<AccessIdentity[]>(
                    this.client.GET('/api/admin/access/identities', { params: { query: { search } } }),
                ),
            /** The areas that are not named stay as they are */
            update: (identityId: string, body: AccessUpdate) =>
                this.unwrap<void>(
                    this.client.PUT('/api/admin/access/identities/{identityId}', {
                        params: { path: { identityId } },
                        body,
                    }),
                ),
            /** Creates it or replaces its levels */
            saveProfile: (profile: string, body: AccessProfileSave) =>
                this.unwrap<void>(
                    this.client.PUT('/api/admin/access/profiles/{profile}', { params: { path: { profile } }, body }),
                ),
            deleteProfile: (profile: string) =>
                this.unwrap<void>(
                    this.client.DELETE('/api/admin/access/profiles/{profile}', { params: { path: { profile } } }),
                ),
        },
    };
}
