import { OAuth2Api } from '@ory/hydra-client-fetch';

import { getHydraError } from '@mocks/hydra.mock';

import { TokenService } from './token.service';

describe('TokenService', () => {
    const oauth2Api = { introspectOAuth2Token: vi.fn() };
    const service = new TokenService(oauth2Api as unknown as OAuth2Api);

    describe('TokenService introspect', () => {
        it('should fail when Hydra fails', async () => {
            oauth2Api.introspectOAuth2Token.mockRejectedValue(getHydraError(401));

            await expect(service.introspect({ token: 'token' })).rejects.toThrow();
        });

        it('should answer only that an inactive token is not active', async () => {
            oauth2Api.introspectOAuth2Token.mockResolvedValue({ active: false, sub: 'ada' });

            const token = await service.introspect({ token: 'token', scope: '' });

            expect(token).toStrictEqual({ active: false });
            expect(oauth2Api.introspectOAuth2Token).toHaveBeenCalledWith({ token: 'token', scope: undefined });
        });

        it('should introspect the token with the scopes it must have', async () => {
            oauth2Api.introspectOAuth2Token.mockResolvedValue({ active: true, sub: 'ada', scope: 'openid' });

            const token = await service.introspect({ token: 'token', scope: 'openid' });

            expect(token).toMatchObject({ active: true, subject: 'ada', scope: ['openid'] });
            expect(oauth2Api.introspectOAuth2Token).toHaveBeenCalledWith({ token: 'token', scope: 'openid' });
        });
    });
});
