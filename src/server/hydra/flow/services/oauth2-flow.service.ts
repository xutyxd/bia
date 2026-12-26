import { inject, injectable } from 'inversify';

import { OAuth2Api } from '@ory/hydra-client-fetch';
import { IdentityApi } from '@ory/kratos-client-fetch';

import { Identity, OAuth2ConsentRequest } from '../../../../package';

import { ICurrentSession } from '../../../auth';
import { CommonTokens, IEnvironmentService } from '../../../crosscutting/common';
import { KratosTokens } from '../../../kratos/kratos.tokens';
import { HydraTokens } from '../../hydra.tokens';

import { needsLogin } from '../functions/needs-login.function';
import { rememberLogin } from '../functions/remember-login.function';
import { toIdTokenClaims } from '../functions/to-id-token-claims.function';
import { toOAuth2ConsentRequest } from '../functions/to-oauth2-consent-request.function';
import { toOAuth2LoginRequest } from '../functions/to-oauth2-login-request.function';
import { toOAuth2LogoutRequest } from '../functions/to-oauth2-logout-request.function';
import { IOAuth2FlowService } from '../interfaces';

/** What the application receives when the user says no */
const DENIED = { error: 'access_denied', error_description: 'The resource owner denied the request' };

/**
 * Login and consent provider of Hydra. The subject is always the id of the identity of Kratos,
 * so Hydra, Kratos and Keto talk about the same user.
 */
@injectable()
export class OAuth2FlowService implements IOAuth2FlowService {
    constructor(
        @inject(CommonTokens.IEnvironmentService)
        private readonly environment: Pick<IEnvironmentService, 'publicUrl'>,
        @inject(HydraTokens.OAuth2Api) private readonly oauth2Api: OAuth2Api,
        @inject(KratosTokens.IdentityApi) private readonly identityApi: Pick<IdentityApi, 'disableSession'>,
    ) {}

    /** Screen of Kratos (through our own server), coming back to the screen of the flow */
    private kratosUrl(type: string, screen: string, query: Record<string, string>, refresh = false) {
        const params = new URLSearchParams({
            return_to: `${this.environment.publicUrl}/oauth2/${screen}?${new URLSearchParams(query)}`,
        });

        if (refresh) {
            params.set('refresh', 'true');
        }

        return `/${type}?${params}`;
    }

    public async getLogin(challenge: string) {
        return toOAuth2LoginRequest(await this.oauth2Api.getOAuth2LoginRequest({ loginChallenge: challenge }));
    }

    public async login(challenge: string, session?: ICurrentSession) {
        const request = await this.oauth2Api.getOAuth2LoginRequest({ loginChallenge: challenge });

        // Hydra remembers the user: it must be accepted as it is, without asking
        if (request.skip) {
            const { redirect_to } = await this.oauth2Api.acceptOAuth2LoginRequest({
                loginChallenge: challenge,
                acceptOAuth2LoginRequest: { subject: request.subject },
            });

            return redirect_to;
        }

        if (!session) {
            return this.kratosUrl('login', 'login', { login_challenge: challenge });
        }

        if (needsLogin(request.request_url, session.authenticatedAt)) {
            return this.kratosUrl('login', 'login', { login_challenge: challenge }, true);
        }

        return this.acceptLogin(challenge, session);
    }

    public async acceptLogin(challenge: string, session: ICurrentSession) {
        const { redirect_to } = await this.oauth2Api.acceptOAuth2LoginRequest({
            loginChallenge: challenge,
            acceptOAuth2LoginRequest: {
                subject: session.identity.id,
                ...rememberLogin(session.expiresAt),
                amr: session.methods,
                // Links both sessions: Hydra can close the one of Kratos when the user logs out
                identity_provider_session_id: session.id,
            },
        });

        return redirect_to;
    }

    public async rejectLogin(challenge: string) {
        const { redirect_to } = await this.oauth2Api.rejectOAuth2LoginRequest({
            loginChallenge: challenge,
            rejectOAuth2Request: DENIED,
        });

        return redirect_to;
    }

    public registrationUrl(challenge?: string) {
        return challenge ? this.kratosUrl('registration', 'login', { login_challenge: challenge }) : '/registration';
    }

    public async getConsent(challenge: string) {
        return toOAuth2ConsentRequest(await this.oauth2Api.getOAuth2ConsentRequest({ consentChallenge: challenge }));
    }

    public async consent(challenge: string, session?: ICurrentSession) {
        // Only the user the consent belongs to can give it
        if (!session) {
            return this.kratosUrl('login', 'consent', { consent_challenge: challenge });
        }

        const request = await this.getConsent(challenge);

        if (request.skip && request.subject === session.identity.id) {
            return this.acceptConsent(request, session.identity, request.requestedScopes, false);
        }

        return undefined;
    }

    public async acceptConsent(
        request: OAuth2ConsentRequest,
        identity: Identity,
        grantScope: string[],
        remember: boolean,
    ) {
        // Nothing the application did not ask for
        const scopes = request.requestedScopes.filter((scope) => grantScope.includes(scope));
        const { redirect_to } = await this.oauth2Api.acceptOAuth2ConsentRequest({
            consentChallenge: request.challenge,
            acceptOAuth2ConsentRequest: {
                grant_scope: scopes,
                grant_access_token_audience: request.requestedAudience,
                // Until the user or an administrator revokes it
                ...(remember ? { remember: true, remember_for: 0 } : { remember: false }),
                session: { id_token: toIdTokenClaims(identity, scopes) },
            },
        });

        return redirect_to;
    }

    public async rejectConsent(challenge: string) {
        const { redirect_to } = await this.oauth2Api.rejectOAuth2ConsentRequest({
            consentChallenge: challenge,
            rejectOAuth2Request: DENIED,
        });

        return redirect_to;
    }

    public async getLogout(challenge: string) {
        return toOAuth2LogoutRequest(await this.oauth2Api.getOAuth2LogoutRequest({ logoutChallenge: challenge }));
    }

    public async logout(challenge: string, session?: ICurrentSession) {
        const request = await this.oauth2Api.getOAuth2LogoutRequest({ logoutChallenge: challenge });
        // Hydra only knows the client when it brings an ID token of the user: no other page can do it. And the session
        // of the browser may already be of somebody else
        const trusted = request.rp_initiated === true && request.client?.skip_logout_consent === true;

        if (trusted && (!session || session.identity.id === request.subject)) {
            return this.acceptLogout(challenge, session);
        }

        return undefined;
    }

    public async acceptLogout(challenge: string, session?: ICurrentSession) {
        // First Kratos: if it fails, the user is still logged in everywhere, not half logged out
        if (session) {
            await this.identityApi.disableSession({ id: session.id });
        }

        const { redirect_to } = await this.oauth2Api.acceptOAuth2LogoutRequest({ logoutChallenge: challenge });

        return redirect_to;
    }

    public async rejectLogout(challenge: string) {
        await this.oauth2Api.rejectOAuth2LogoutRequest({ logoutChallenge: challenge });

        // Hydra does not say where to go: the start of this app
        return `${this.environment.publicUrl}/`;
    }
}
