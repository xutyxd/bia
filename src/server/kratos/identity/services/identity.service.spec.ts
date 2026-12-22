import { IdentityApi } from '@ory/kratos-client-fetch';

import { getKratosIdentity, getRawResponse, IDENTITY_ID } from '@mocks/ory.mock';

import { IdentityService } from './identity.service';

describe('IdentityService', () => {
    const identityApi = {
        listIdentitiesRaw: vi.fn(),
        getIdentity: vi.fn(),
        createIdentity: vi.fn(),
        patchIdentity: vi.fn(),
        deleteIdentity: vi.fn(),
        createRecoveryCodeForIdentity: vi.fn(),
    };
    const service = new IdentityService(identityApi as unknown as IdentityApi);

    describe('IdentityService list', () => {
        it('should not filter without search', async () => {
            identityApi.listIdentitiesRaw.mockResolvedValue(getRawResponse([]));

            const page = await service.list({ search: '' });

            expect(page).toStrictEqual({ data: [], nextPageToken: undefined });
            expect(identityApi.listIdentitiesRaw).toHaveBeenCalledWith({
                pageSize: 25,
                pageToken: undefined,
                previewCredentialsIdentifierSimilar: undefined,
            });
        });

        it('should search and return the next page', async () => {
            identityApi.listIdentitiesRaw.mockResolvedValue(getRawResponse([getKratosIdentity()], 'next'));

            const page = await service.list({ search: 'ada', pageToken: 'current' });

            expect(page.data).toHaveLength(1);
            expect(page.nextPageToken).toBe('next');
            expect(identityApi.listIdentitiesRaw).toHaveBeenCalledWith({
                pageSize: 25,
                pageToken: 'current',
                previewCredentialsIdentifierSimilar: 'ada',
            });
        });
    });

    describe('IdentityService get', () => {
        it('should return the identity', async () => {
            identityApi.getIdentity.mockResolvedValue(getKratosIdentity());

            const identity = await service.get(IDENTITY_ID);

            expect(identity.id).toBe(IDENTITY_ID);
            expect(identityApi.getIdentity).toHaveBeenCalledWith({ id: IDENTITY_ID });
        });
    });

    describe('IdentityService create', () => {
        it('should create it without credentials', async () => {
            const traits = { email: 'ada@example.com' };
            identityApi.createIdentity.mockResolvedValue(getKratosIdentity());

            await service.create({ schemaId: 'default', traits });

            expect(identityApi.createIdentity).toHaveBeenCalledWith({
                createIdentityBody: { schema_id: 'default', traits },
            });
        });
    });

    describe('IdentityService update', () => {
        it('should change only traits and state', async () => {
            const traits = { email: 'ada@example.com' };
            identityApi.patchIdentity.mockResolvedValue(getKratosIdentity({ state: 'inactive' }));

            const identity = await service.update(IDENTITY_ID, { traits, state: 'inactive' });

            expect(identity.state).toBe('inactive');
            expect(identityApi.patchIdentity).toHaveBeenCalledWith({
                id: IDENTITY_ID,
                jsonPatch: [
                    { op: 'replace', path: '/traits', value: traits },
                    { op: 'replace', path: '/state', value: 'inactive' },
                ],
            });
        });
    });

    describe('IdentityService delete', () => {
        it('should delete the identity', async () => {
            await service.delete(IDENTITY_ID);

            expect(identityApi.deleteIdentity).toHaveBeenCalledWith({ id: IDENTITY_ID });
        });
    });

    describe('IdentityService recoveryCode', () => {
        it('should return code, link and expiration', async () => {
            identityApi.createRecoveryCodeForIdentity.mockResolvedValue({
                recovery_code: '123456',
                recovery_link: 'http://localhost:4200/recovery?flow=1',
                expires_at: new Date('2026-01-01T10:00:00Z'),
            });

            const recoveryCode = await service.recoveryCode(IDENTITY_ID);

            expect(recoveryCode).toStrictEqual({
                code: '123456',
                link: 'http://localhost:4200/recovery?flow=1',
                expiresAt: '2026-01-01T10:00:00.000Z',
            });
        });
    });
});
