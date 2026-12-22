import { OAuth2Api } from '@ory/hydra-client-fetch';

import { CLIENT_ID, getHydraClient, getHydraError } from '@mocks/hydra.mock';
import { getRawResponse } from '@mocks/ory.mock';

import { OAuth2ClientService } from './oauth2-client.service';

describe('OAuth2ClientService', () => {
    const oauth2Api = {
        listOAuth2ClientsRaw: vi.fn(),
        getOAuth2Client: vi.fn(),
        createOAuth2Client: vi.fn(),
        setOAuth2Client: vi.fn(),
        deleteOAuth2Client: vi.fn(),
        patchOAuth2Client: vi.fn(),
        deleteOAuth2Token: vi.fn(),
    };
    const service = new OAuth2ClientService(oauth2Api as unknown as OAuth2Api);

    describe('OAuth2ClientService list', () => {
        it('should not filter with empty filters', async () => {
            oauth2Api.listOAuth2ClientsRaw.mockResolvedValue(getRawResponse([]));

            const page = await service.list({ clientName: '', owner: '' });

            expect(page).toStrictEqual({ data: [], nextPageToken: undefined });
            expect(oauth2Api.listOAuth2ClientsRaw).toHaveBeenCalledWith({
                pageSize: 25,
                pageToken: undefined,
                clientName: undefined,
                owner: undefined,
            });
        });

        it('should filter and return the next page', async () => {
            oauth2Api.listOAuth2ClientsRaw.mockResolvedValue(getRawResponse([getHydraClient()], 'next'));

            const page = await service.list({ clientName: 'Edge', owner: 'edge', pageToken: 'current' });

            expect(page.data).toHaveLength(1);
            expect(page.data[0].clientId).toBe(CLIENT_ID);
            expect(page.nextPageToken).toBe('next');
            expect(oauth2Api.listOAuth2ClientsRaw).toHaveBeenCalledWith({
                pageSize: 25,
                pageToken: 'current',
                clientName: 'Edge',
                owner: 'edge',
            });
        });
    });

    describe('OAuth2ClientService get', () => {
        it('should return the client', async () => {
            oauth2Api.getOAuth2Client.mockResolvedValue(getHydraClient());

            const client = await service.get(CLIENT_ID);

            expect(client.clientId).toBe(CLIENT_ID);
            expect(oauth2Api.getOAuth2Client).toHaveBeenCalledWith({ id: CLIENT_ID });
        });
    });

    describe('OAuth2ClientService create', () => {
        it('should not return a secret when Hydra does not send it', async () => {
            oauth2Api.createOAuth2Client.mockResolvedValue(getHydraClient({ token_endpoint_auth_method: 'none' }));

            const created = await service.create({ tokenEndpointAuthMethod: 'none' });

            expect(created.clientSecret).toBeUndefined();
        });

        it('should return the client and its secret', async () => {
            oauth2Api.createOAuth2Client.mockResolvedValue(getHydraClient({ client_secret: 'secret' }));

            const created = await service.create({ clientId: CLIENT_ID, scope: ['reports:read'] });

            expect(created.client.clientId).toBe(CLIENT_ID);
            expect(created.client).not.toHaveProperty('clientSecret');
            expect(created.clientSecret).toBe('secret');
            expect(oauth2Api.createOAuth2Client).toHaveBeenCalledWith({
                oAuth2Client: expect.objectContaining({ client_id: CLIENT_ID, scope: 'reports:read' }),
            });
        });
    });

    describe('OAuth2ClientService update', () => {
        it('should not replace a client that does not exist', async () => {
            oauth2Api.getOAuth2Client.mockRejectedValue(getHydraError(404));

            await expect(service.update(CLIENT_ID, { clientName: 'Renamed' })).rejects.toBeInstanceOf(Error);
            expect(oauth2Api.setOAuth2Client).not.toHaveBeenCalled();
        });

        it('should keep what the BFF does not model, and never send the secret', async () => {
            oauth2Api.getOAuth2Client.mockResolvedValue(
                getHydraClient({
                    contacts: ['ops@example.com'],
                    client_secret: 'hash',
                    registration_access_token: 'token',
                }),
            );
            oauth2Api.setOAuth2Client.mockResolvedValue(getHydraClient());

            await service.update(CLIENT_ID, { clientName: 'Renamed' });

            const sent = oauth2Api.setOAuth2Client.mock.calls[0][0].oAuth2Client;
            expect(sent).toMatchObject({ contacts: ['ops@example.com'], client_name: 'Renamed' });
            expect(sent).not.toHaveProperty('client_secret');
            expect(sent).not.toHaveProperty('registration_access_token');
        });

        it('should replace the client with the id of the path', async () => {
            oauth2Api.getOAuth2Client.mockResolvedValue(getHydraClient());
            oauth2Api.setOAuth2Client.mockResolvedValue(getHydraClient({ client_name: 'Renamed' }));

            const client = await service.update(CLIENT_ID, { clientId: 'other', clientName: 'Renamed' });

            expect(client.clientName).toBe('Renamed');
            expect(oauth2Api.setOAuth2Client).toHaveBeenCalledWith({
                id: CLIENT_ID,
                oAuth2Client: expect.objectContaining({ client_id: CLIENT_ID, client_name: 'Renamed' }),
            });
            expect(oauth2Api.setOAuth2Client.mock.calls[0][0].oAuth2Client).not.toHaveProperty('client_secret');
        });
    });

    describe('OAuth2ClientService delete', () => {
        it('should delete the client', async () => {
            await service.delete(CLIENT_ID);

            expect(oauth2Api.deleteOAuth2Client).toHaveBeenCalledWith({ id: CLIENT_ID });
        });
    });

    describe('OAuth2ClientService rotateSecret', () => {
        it('should not return the secret when Hydra fails', async () => {
            oauth2Api.patchOAuth2Client.mockRejectedValue(getHydraError(404));

            await expect(service.rotateSecret(CLIENT_ID)).rejects.toThrow();
        });

        it('should set a new random secret and return it', async () => {
            const first = await service.rotateSecret(CLIENT_ID);
            const second = await service.rotateSecret(CLIENT_ID);

            expect(first.clientSecret).toMatch(/^[\w-]{43}$/);
            expect(second.clientSecret).not.toBe(first.clientSecret);
            expect(oauth2Api.patchOAuth2Client).toHaveBeenNthCalledWith(1, {
                id: CLIENT_ID,
                jsonPatch: [{ op: 'replace', path: '/client_secret', value: first.clientSecret }],
            });
        });
    });

    describe('OAuth2ClientService revokeTokens', () => {
        it('should not revoke when the client does not exist', async () => {
            oauth2Api.getOAuth2Client.mockRejectedValue(getHydraError(404));

            await expect(service.revokeTokens('unknown')).rejects.toThrow();
            expect(oauth2Api.deleteOAuth2Token).not.toHaveBeenCalled();
        });

        it('should revoke every token of the client', async () => {
            oauth2Api.getOAuth2Client.mockResolvedValue(getHydraClient());

            await service.revokeTokens(CLIENT_ID);

            expect(oauth2Api.getOAuth2Client).toHaveBeenCalledWith({ id: CLIENT_ID });
            expect(oauth2Api.deleteOAuth2Token).toHaveBeenCalledWith({ clientId: CLIENT_ID });
        });
    });
});
