import { inject, injectable } from 'inversify';

import { OAuth2Api } from '@ory/hydra-client-fetch';

import { nextPageToken } from '../../../crosscutting/ory/functions/next-page-token.function';

import { HydraTokens } from '../../hydra.tokens';

import { toConsentSession } from '../functions/to-consent-session.function';
import { ISubjectService } from '../interfaces';

const PAGE_SIZE = 25;

/** What Hydra remembers of a user: the applications it granted access to, and its login */
@injectable()
export class SubjectService implements ISubjectService {
    constructor(@inject(HydraTokens.OAuth2Api) private readonly oauth2Api: OAuth2Api) {}

    public async listConsents(subject: string, pageToken?: string) {
        const response = await this.oauth2Api.listOAuth2ConsentSessionsRaw({ subject, pageSize: PAGE_SIZE, pageToken });
        const sessions = await response.value();

        return { data: sessions.map(toConsentSession), nextPageToken: nextPageToken(response.raw) };
    }

    public async revokeConsents(subject: string, clientId?: string) {
        // Hydra also revokes the tokens issued with them
        await this.oauth2Api.revokeOAuth2ConsentSessions(
            clientId ? { subject, client: clientId } : { subject, all: true },
        );
    }

    public async revokeLoginSessions(subject: string) {
        await this.oauth2Api.revokeOAuth2LoginSessions({ subject });
    }
}
