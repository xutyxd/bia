import { getHydraFlowClient } from '@mocks/hydra.mock';

import { toOAuth2FlowClient } from './to-oauth2-flow-client.function';

describe('toOAuth2FlowClient', () => {
    it('should answer an empty id without client', () => {
        expect(toOAuth2FlowClient()).toStrictEqual({
            clientId: '',
            clientName: undefined,
            owner: undefined,
            logoUri: undefined,
            clientUri: undefined,
            policyUri: undefined,
            tosUri: undefined,
        });
    });

    it('should keep only what the user sees, never the configuration', () => {
        const client = toOAuth2FlowClient(getHydraFlowClient({ owner: 'Bia', client_secret: 'secret' }));

        expect(client).toStrictEqual({
            clientId: 'portal',
            clientName: 'Portal',
            owner: 'Bia',
            logoUri: 'https://portal.example.com/logo.png',
            clientUri: 'https://portal.example.com',
            policyUri: 'https://portal.example.com/privacy',
            tosUri: 'https://portal.example.com/terms',
        });
    });
});
