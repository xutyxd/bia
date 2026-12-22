import { OAuth2Client } from '@package';

import { newClientDraft, toClientDraft, toClientInput } from './client-draft.function';

function getClient(overrides: Partial<OAuth2Client> = {}): OAuth2Client {
    return {
        clientId: 'portal',
        clientName: 'Portal',
        grantTypes: ['authorization_code'],
        responseTypes: ['code'],
        tokenEndpointAuthMethod: 'client_secret_basic',
        skipConsent: false,
        redirectUris: ['https://portal.test/cb'],
        postLogoutRedirectUris: [],
        allowedCorsOrigins: [],
        scope: ['openid'],
        audience: [],
        ...overrides,
    } as OAuth2Client;
}

describe('clientDraft', () => {
    describe('newClientDraft function', () => {
        it('should start as a web application with automatic client_id', () => {
            expect(newClientDraft()).toMatchObject({
                clientIdMode: 'auto',
                grantTypes: ['authorization_code', 'refresh_token'],
                responseTypes: ['code'],
                scope: ['openid', 'offline_access'],
            });
        });
    });

    describe('toClientDraft function', () => {
        it('should leave empty metadata out', () => {
            expect(toClientDraft(getClient({ metadata: {} })).metadata).toBe('');
        });

        it('should write the client as a draft, JSON fields as text', () => {
            const draft = toClientDraft(getClient({ metadata: { team: 'energy' }, jwks: { keys: [] } }));

            expect(draft).toMatchObject({
                clientIdMode: 'manual',
                clientId: 'portal',
                owner: '',
                redirectUris: ['https://portal.test/cb'],
            });
            expect(JSON.parse(draft.metadata)).toStrictEqual({ team: 'energy' });
            expect(JSON.parse(draft.jwks)).toStrictEqual({ keys: [] });
        });

        it('should copy the lists, not share them', () => {
            const client = getClient();

            toClientDraft(client).redirectUris.push('https://other.test');

            expect(client.redirectUris).toStrictEqual(['https://portal.test/cb']);
        });
    });

    describe('toClientInput function', () => {
        it('should fail when the metadata is not an object', () => {
            expect(() => toClientInput({ ...newClientDraft(), metadata: '[1]' })).toThrow(SyntaxError);
        });

        it('should let Hydra create the client_id in auto mode', () => {
            expect(toClientInput({ ...newClientDraft(), clientId: 'ignored' }).clientId).toBeUndefined();
        });

        it('should send the client_id written in manual mode', () => {
            expect(toClientInput({ ...newClientDraft(), clientIdMode: 'manual', clientId: ' portal ' }).clientId).toBe(
                'portal',
            );
        });

        it('should trim texts, drop empty list items and read the JSON fields', () => {
            const input = toClientInput({
                ...newClientDraft(),
                clientName: ' Portal ',
                redirectUris: [' https://portal.test/cb ', ''],
                metadata: '{ "team": "energy" }',
            });

            expect(input).toMatchObject({
                clientName: 'Portal',
                redirectUris: ['https://portal.test/cb'],
                metadata: { team: 'energy' },
                jwks: undefined,
                accessTokenStrategy: undefined,
            });
        });
    });
});
