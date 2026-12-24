import { redirectClient } from './redirect-client.function';

describe('redirectClient', () => {
    it('should find the application in the address of Hydra', () => {
        expect(redirectClient('https://hydra/oauth2/auth?client_id=app&login_verifier=x')).toBe('app');
    });

    it.each(['https://hydra/next', '/login'])('should not find it in %s', (url) => {
        expect(redirectClient(url)).toBeUndefined();
    });
});
