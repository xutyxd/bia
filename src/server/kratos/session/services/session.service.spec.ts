import { IdentityApi } from '@ory/kratos-client-fetch';

import { getKratosSession, getRawResponse, IDENTITY_ID, SESSION_ID } from '@mocks/ory.mock';

import { SessionService } from './session.service';

describe('SessionService', () => {
    const identityApi = {
        listSessionsRaw: vi.fn(),
        listIdentitySessionsRaw: vi.fn(),
        disableSession: vi.fn(),
        deleteIdentitySessions: vi.fn(),
    };
    const service = new SessionService(identityApi as unknown as IdentityApi);

    describe('SessionService list', () => {
        it.each([
            [undefined, undefined],
            ['true', true],
            ['false', false],
        ] as const)('should filter by active %s', async (active, expected) => {
            identityApi.listSessionsRaw.mockResolvedValue(getRawResponse([]));

            await service.list({ active });

            expect(identityApi.listSessionsRaw).toHaveBeenCalledWith(expect.objectContaining({ active: expected }));
        });

        it('should return sessions and next page', async () => {
            identityApi.listSessionsRaw.mockResolvedValue(getRawResponse([getKratosSession()], 'next'));

            const page = await service.list({});

            expect(page.data[0].id).toBe(SESSION_ID);
            expect(page.nextPageToken).toBe('next');
        });
    });

    describe('SessionService listByIdentity', () => {
        it('should ignore the next page when this one is not full', async () => {
            identityApi.listIdentitySessionsRaw.mockResolvedValue(getRawResponse([getKratosSession()], 'next'));

            const page = await service.listByIdentity(IDENTITY_ID);

            expect(page.data).toHaveLength(1);
            expect(page.nextPageToken).toBeUndefined();
        });

        it('should return the next page when this one is full', async () => {
            const sessions = Array.from({ length: 25 }, () => getKratosSession());
            identityApi.listIdentitySessionsRaw.mockResolvedValue(getRawResponse(sessions, 'next'));

            const page = await service.listByIdentity(IDENTITY_ID, 'current');

            expect(page.nextPageToken).toBe('next');
            expect(identityApi.listIdentitySessionsRaw).toHaveBeenCalledWith({
                id: IDENTITY_ID,
                pageSize: 25,
                pageToken: 'current',
            });
        });
    });

    describe('SessionService revoke', () => {
        it('should revoke one session', async () => {
            await service.revoke(SESSION_ID);

            expect(identityApi.disableSession).toHaveBeenCalledWith({ id: SESSION_ID });
        });
    });

    describe('SessionService revokeByIdentity', () => {
        it('should revoke every session of the identity', async () => {
            await service.revokeByIdentity(IDENTITY_ID);

            expect(identityApi.deleteIdentitySessions).toHaveBeenCalledWith({ id: IDENTITY_ID });
        });
    });
});
