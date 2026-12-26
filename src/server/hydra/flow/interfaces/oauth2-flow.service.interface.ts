import { Identity, OAuth2ConsentRequest, OAuth2LoginRequest, OAuth2LogoutRequest } from '../../../../package';

import { ICurrentSession } from '../../../auth';

/** Login, consent and logout requests of Hydra. Every method that finishes one answers where the browser goes */
export interface IOAuth2FlowService {
    getLogin: (challenge: string) => Promise<OAuth2LoginRequest>;
    /** Accepts the login when Hydra already knows the user or there is a session; if not, the login of Kratos */
    login: (challenge: string, session?: ICurrentSession) => Promise<string>;
    acceptLogin: (challenge: string, session: ICurrentSession) => Promise<string>;
    rejectLogin: (challenge: string) => Promise<string>;
    /** Registration of Kratos, coming back to the login when there is a challenge */
    registrationUrl: (challenge?: string) => string;

    getConsent: (challenge: string) => Promise<OAuth2ConsentRequest>;
    /** Accepts the consent when it needs no screen; undefined when the user has to decide */
    consent: (challenge: string, session?: ICurrentSession) => Promise<string | undefined>;
    acceptConsent: (
        request: OAuth2ConsentRequest,
        identity: Identity,
        grantScope: string[],
        remember: boolean,
    ) => Promise<string>;
    rejectConsent: (challenge: string) => Promise<string>;

    getLogout: (challenge: string) => Promise<OAuth2LogoutRequest>;
    /** Accepts the logout when it needs no screen; undefined when the user has to confirm it */
    logout: (challenge: string, session?: ICurrentSession) => Promise<string | undefined>;
    /** Also closes the session of Kratos of the browser */
    acceptLogout: (challenge: string, session?: ICurrentSession) => Promise<string>;
    rejectLogout: (challenge: string) => Promise<string>;
}
