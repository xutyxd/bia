import { OAuth2Api } from '@ory/hydra-client-fetch';

import { CLIENT_ID, getHydraConsentSession, SUBJECT } from '@mocks/hydra.mock';
import { getRawResponse } from '@mocks/ory.mock';

import { SubjectService } from './subject.service';

describe('SubjectService', () => {
    const oauth2Api = {
        listOAuth2ConsentSessionsRaw: vi.fn(),
        revokeOAuth2ConsentSessions: vi.fn(),
        revokeOAuth2LoginSessions: vi.fn(),
    };
    const service = new SubjectService(oauth2Api as unknown as OAuth2Api);

    describe('SubjectService listConsents', () => {
        it('should return the first page without next page', async () => {
            oauth2Api.listOAuth2ConsentSessionsRaw.mockResolvedValue(getRawResponse([]));

            const page = await service.listConsents(SUBJECT);

            expect(page).toStrictEqual({ data: [], nextPageToken: undefined });
            expect(oauth2Api.listOAuth2ConsentSessionsRaw).toHaveBeenCalledWith({
                subject: SUBJECT,
                pageSize: 25,
                pageToken: undefined,
            });
        });

        it('should return the consents and the next page', async () => {
            oauth2Api.listOAuth2ConsentSessionsRaw.mockResolvedValue(
                getRawResponse([getHydraConsentSession()], 'next'),
            );

            const page = await service.listConsents(SUBJECT, 'current');

            expect(page.data[0].clientId).toBe(CLIENT_ID);
            expect(page.nextPageToken).toBe('next');
            expect(oauth2Api.listOAuth2ConsentSessionsRaw).toHaveBeenCalledWith({
                subject: SUBJECT,
                pageSize: 25,
                pageToken: 'current',
            });
        });
    });

    describe('SubjectService revokeConsents', () => {
        it('should revoke every consent without client', async () => {
            await service.revokeConsents(SUBJECT);

            expect(oauth2Api.revokeOAuth2ConsentSessions).toHaveBeenCalledWith({ subject: SUBJECT, all: true });
        });

        it('should revoke only the consents of one client', async () => {
            await service.revokeConsents(SUBJECT, CLIENT_ID);

            expect(oauth2Api.revokeOAuth2ConsentSessions).toHaveBeenCalledWith({
                subject: SUBJECT,
                client: CLIENT_ID,
            });
        });
    });

    describe('SubjectService revokeLoginSessions', () => {
        it('should revoke the login sessions of the subject', async () => {
            await service.revokeLoginSessions(SUBJECT);

            expect(oauth2Api.revokeOAuth2LoginSessions).toHaveBeenCalledWith({ subject: SUBJECT });
        });
    });
});
