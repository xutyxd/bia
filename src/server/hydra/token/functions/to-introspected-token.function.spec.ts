import { toIntrospectedToken } from './to-introspected-token.function';

describe('toIntrospectedToken', () => {
    it('should tell nothing else of a token that is not active', () => {
        const token = toIntrospectedToken({ active: false, sub: 'ada', client_id: 'client', scope: 'openid' });

        expect(token).toStrictEqual({ active: false });
    });

    it('should leave missing dates and scopes empty', () => {
        const token = toIntrospectedToken({ active: true, exp: 0 });

        expect(token.scope).toStrictEqual([]);
        expect(token.expiresAt).toBeUndefined();
        expect(token.issuedAt).toBeUndefined();
        expect(token.notBefore).toBeUndefined();
    });

    it('should map an active token with dates in seconds', () => {
        const token = toIntrospectedToken({
            active: true,
            sub: 'ada',
            client_id: 'client',
            scope: 'openid offline',
            aud: ['https://api.example.com'],
            iss: 'https://hydra.example.com',
            token_type: 'Bearer',
            token_use: 'access_token',
            username: 'ada',
            exp: 1767261600,
            iat: 1767258000,
            nbf: 1767258000,
            ext: { tenant: 'edge' },
        });

        expect(token).toStrictEqual({
            active: true,
            subject: 'ada',
            clientId: 'client',
            scope: ['openid', 'offline'],
            audience: ['https://api.example.com'],
            issuer: 'https://hydra.example.com',
            tokenType: 'Bearer',
            tokenUse: 'access_token',
            username: 'ada',
            expiresAt: '2026-01-01T10:00:00.000Z',
            issuedAt: '2026-01-01T09:00:00.000Z',
            notBefore: '2026-01-01T09:00:00.000Z',
            ext: { tenant: 'edge' },
        });
    });
});
