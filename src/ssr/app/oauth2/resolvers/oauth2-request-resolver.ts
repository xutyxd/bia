import { inject, makeStateKey, TransferState } from '@angular/core';
import { ResolveFn } from '@angular/router';

import { BiaApiError, OAuth2ConsentRequest, OAuth2LoginRequest, OAuth2LogoutRequest } from '@package';

import { CommonTokens } from '@common/common.tokens';

import { IOAuth2State } from '../interfaces/oauth2-state.interface';

interface IOAuth2Requests {
    login: OAuth2LoginRequest;
    consent: OAuth2ConsentRequest;
    logout: OAuth2LogoutRequest;
}

/** Request of Hydra of the url (`?login_challenge=`, `?consent_challenge=`, `?logout_challenge=`) */
export function oauth2RequestResolver<K extends keyof IOAuth2Requests>(
    type: K,
): ResolveFn<IOAuth2State<IOAuth2Requests[K]>> {
    // Define cache key
    const key = makeStateKey<IOAuth2State<IOAuth2Requests[K]>>(`OAUTH2_${type.toUpperCase()}`);

    return async (route) => {
        const transferState = inject(TransferState);
        const authApi = inject(CommonTokens.AUTH_API);

        const challenge = route.queryParamMap.get(`${type}_challenge`);

        if (!challenge) {
            return { request: null, status: 400 };
        }

        if (transferState.hasKey(key)) {
            return transferState.get(key, { request: null, status: 500 });
        }

        const get = authApi.oauth2[type].get as (challenge: string) => Promise<IOAuth2Requests[K]>;
        const state = await get(challenge).then(
            (request) => ({ request, status: 200 }),
            (error) => ({ request: null, status: error instanceof BiaApiError ? error.status : 500 }),
        );
        // Save for client
        transferState.set(key, state);

        return state;
    };
}
