import { getHydraError, getHydraHandledError } from '@mocks/hydra.mock';

import { handledRedirect } from './handled-redirect.function';

describe('handledRedirect', () => {
    it('should ignore anything that is not an error of Hydra', async () => {
        await expect(handledRedirect(new Error('Hydra is down'))).resolves.toBeUndefined();
    });

    it('should ignore other errors of Hydra', async () => {
        await expect(handledRedirect(getHydraError(404))).resolves.toBeUndefined();
    });

    it('should ignore a 410 without where to go', async () => {
        await expect(handledRedirect(getHydraHandledError())).resolves.toBeUndefined();
    });

    it('should continue where Hydra says, and leave the body for others', async () => {
        const error = getHydraHandledError('http://localhost:4444/oauth2/auth?login_verifier=v');

        await expect(handledRedirect(error)).resolves.toBe('http://localhost:4444/oauth2/auth?login_verifier=v');
        await expect(error.response.json()).resolves.toStrictEqual({
            redirect_to: 'http://localhost:4444/oauth2/auth?login_verifier=v',
        });
    });
});
