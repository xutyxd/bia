import { OAuth2Api } from '@ory/hydra-client-fetch';

import { TrustedJwtIssuerCreate } from '../../../../package';

import { getHydraError, getHydraKey, getHydraTrustedIssuer, TRUSTED_ISSUER_ID } from '@mocks/hydra.mock';
import { getRawResponse } from '@mocks/ory.mock';

import { TrustedJwtIssuerService } from './trusted-jwt-issuer.service';

function getCreate(overrides: Partial<TrustedJwtIssuerCreate> = {}): TrustedJwtIssuerCreate {
    return {
        issuer: 'https://issuer.example.com',
        subject: 'ada@example.com',
        scope: ['reports:read'],
        expiresAt: '2027-01-01T10:00:00.000Z',
        jwk: { kty: 'RSA', kid: 'issuer-key', alg: 'RS256', use: 'sig', n: 'modulus', e: 'AQAB' },
        ...overrides,
    };
}

describe('TrustedJwtIssuerService', () => {
    const oauth2Api = {
        listTrustedOAuth2JwtGrantIssuersRaw: vi.fn(),
        getTrustedOAuth2JwtGrantIssuer: vi.fn(),
        trustOAuth2JwtGrantIssuer: vi.fn(),
        deleteTrustedOAuth2JwtGrantIssuer: vi.fn(),
    };
    const service = new TrustedJwtIssuerService(oauth2Api as unknown as OAuth2Api);

    describe('TrustedJwtIssuerService list', () => {
        it('should not filter without issuer', async () => {
            oauth2Api.listTrustedOAuth2JwtGrantIssuersRaw.mockResolvedValue(getRawResponse([]));

            const page = await service.list({ issuer: '' });

            expect(page).toStrictEqual({ data: [], nextPageToken: undefined });
            expect(oauth2Api.listTrustedOAuth2JwtGrantIssuersRaw).toHaveBeenCalledWith({
                pageSize: 25,
                pageToken: undefined,
                issuer: undefined,
            });
        });

        it('should filter by issuer and return the next page', async () => {
            oauth2Api.listTrustedOAuth2JwtGrantIssuersRaw.mockResolvedValue(
                getRawResponse([getHydraTrustedIssuer()], 'next'),
            );

            const page = await service.list({ issuer: 'https://issuer.example.com', pageToken: 'current' });

            expect(page.data[0].id).toBe(TRUSTED_ISSUER_ID);
            expect(page.nextPageToken).toBe('next');
            expect(oauth2Api.listTrustedOAuth2JwtGrantIssuersRaw).toHaveBeenCalledWith({
                pageSize: 25,
                pageToken: 'current',
                issuer: 'https://issuer.example.com',
            });
        });
    });

    describe('TrustedJwtIssuerService get', () => {
        it('should return the issuer', async () => {
            oauth2Api.getTrustedOAuth2JwtGrantIssuer.mockResolvedValue(getHydraTrustedIssuer());

            const issuer = await service.get(TRUSTED_ISSUER_ID);

            expect(issuer.id).toBe(TRUSTED_ISSUER_ID);
            expect(oauth2Api.getTrustedOAuth2JwtGrantIssuer).toHaveBeenCalledWith({ id: TRUSTED_ISSUER_ID });
        });
    });

    describe('TrustedJwtIssuerService create', () => {
        it('should fail when Hydra rejects it', async () => {
            oauth2Api.trustOAuth2JwtGrantIssuer.mockRejectedValue(getHydraError(409));

            await expect(service.create(getCreate())).rejects.toThrow();
        });

        it('should never send the private fields of the key', async () => {
            oauth2Api.trustOAuth2JwtGrantIssuer.mockResolvedValue(getHydraTrustedIssuer());

            await service.create(getCreate({ jwk: getHydraKey() as TrustedJwtIssuerCreate['jwk'] }));

            const { jwk } = oauth2Api.trustOAuth2JwtGrantIssuer.mock.calls[0][0].trustOAuth2JwtGrantIssuer;
            expect(Object.keys(jwk)).toStrictEqual(['kid', 'alg', 'use', 'kty', 'n', 'e']);
        });

        it('should not send the subject when any subject is allowed', async () => {
            oauth2Api.trustOAuth2JwtGrantIssuer.mockResolvedValue(getHydraTrustedIssuer({ allow_any_subject: true }));

            const issuer = await service.create(getCreate({ allowAnySubject: true }));

            expect(issuer.allowAnySubject).toBe(true);
            expect(oauth2Api.trustOAuth2JwtGrantIssuer).toHaveBeenCalledWith({
                trustOAuth2JwtGrantIssuer: expect.objectContaining({ subject: undefined, allow_any_subject: true }),
            });
        });

        it('should trust the issuer for its subject', async () => {
            oauth2Api.trustOAuth2JwtGrantIssuer.mockResolvedValue(getHydraTrustedIssuer());

            const issuer = await service.create(getCreate());

            expect(issuer.id).toBe(TRUSTED_ISSUER_ID);
            expect(oauth2Api.trustOAuth2JwtGrantIssuer).toHaveBeenCalledWith({
                trustOAuth2JwtGrantIssuer: {
                    issuer: 'https://issuer.example.com',
                    subject: 'ada@example.com',
                    allow_any_subject: false,
                    scope: ['reports:read'],
                    expires_at: new Date('2027-01-01T10:00:00.000Z'),
                    jwk: { kty: 'RSA', kid: 'issuer-key', alg: 'RS256', use: 'sig', n: 'modulus', e: 'AQAB' },
                },
            });
        });
    });

    describe('TrustedJwtIssuerService delete', () => {
        it('should delete the issuer', async () => {
            await service.delete(TRUSTED_ISSUER_ID);

            expect(oauth2Api.deleteTrustedOAuth2JwtGrantIssuer).toHaveBeenCalledWith({ id: TRUSTED_ISSUER_ID });
        });
    });
});
